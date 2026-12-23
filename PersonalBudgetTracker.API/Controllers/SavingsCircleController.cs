using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonalBudgetTracker.API.Data;
using PersonalBudgetTracker.API.DTOs;
using PersonalBudgetTracker.API.Models;
using System.Security.Claims;
using System.Text.RegularExpressions;

namespace PersonalBudgetTracker.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize] // كل مستخدم يرى ويدير جمعياته فقط
    public class SavingsCircleController : ControllerBase
    {
        private const int MinMembers = 2;
        private const int MaxMembers = 50;
        private static readonly DateTime MinDate = new(2000, 1, 1);
        private static readonly Regex PhoneRegex = new(@"^\+?[0-9]{7,15}$");

        private readonly ApplicationDbContext _context;

        public SavingsCircleController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/SavingsCircle
        [HttpGet]
        public async Task<IActionResult> GetCircles()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var circles = await CirclesQuery(userId)
                .AsNoTracking()
                .OrderByDescending(c => c.CreatedAt)
                .ToListAsync();

            return Ok(circles.Select(c => BuildDetails(c, new SavingsCircleSummaryDto())));
        }

        // GET: api/SavingsCircle/5
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetCircle(int id)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var circle = await LoadCircle(id, userId, tracking: false);
            if (circle == null)
                return NotFound("Savings circle not found.");

            return Ok(BuildDetails(circle, new SavingsCircleDetailsDto()));
        }

        // POST: api/SavingsCircle → إنشاء الجمعية مع أعضائها
        [HttpPost]
        public async Task<IActionResult> CreateCircle(SaveSavingsCircleDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var error = ValidateCircleFields(dto) ?? ValidateMembers(dto.Members);
            if (error != null)
                return BadRequest(error);

            var circle = new SavingsCircle
            {
                UserId = userId,
                Name = dto.Name.Trim(),
                MonthlyAmount = dto.MonthlyAmount,
                StartMonth = FirstOfMonth(dto.StartMonth),
                PaymentDueDay = dto.PaymentDueDay,
                GracePeriodDays = dto.GracePeriodDays,
                CreatedAt = DateTime.UtcNow,
                Members = dto.Members.Select(m => new CircleMember
                {
                    Name = m.Name.Trim(),
                    PhoneNumber = NormalizePhone(m.PhoneNumber),
                    PayoutOrder = m.PayoutOrder,
                    IsMe = m.IsMe
                }).ToList()
            };

            _context.SavingsCircles.Add(circle);
            await _context.SaveChangesAsync();

            var created = await LoadCircle(circle.Id, userId, tracking: false);
            return CreatedAtAction(nameof(GetCircle), new { id = circle.Id },
                BuildDetails(created!, new SavingsCircleDetailsDto()));
        }

        // PUT: api/SavingsCircle/5
        [HttpPut("{id:int}")]
        public async Task<IActionResult> UpdateCircle(int id, SaveSavingsCircleDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var circle = await LoadCircle(id, userId, tracking: true);
            if (circle == null)
                return NotFound("Savings circle not found.");

            if (IsCompleted(circle))
                return BadRequest("This savings circle is completed and can no longer be edited.");

            var error = ValidateCircleFields(dto) ?? ValidateMembers(dto.Members);
            if (error != null)
                return BadRequest(error);

            var startMonth = FirstOfMonth(dto.StartMonth);

            if (IsStructureLocked(circle))
            {
                // بعد أول دفعة أو استلام: القسط وشهر البداية وعدد الأعضاء لا تتغير
                if (dto.MonthlyAmount != circle.MonthlyAmount)
                    return BadRequest("Monthly amount cannot be changed after payments or payouts have been recorded.");
                if (startMonth != circle.StartMonth)
                    return BadRequest("Start month cannot be changed after payments or payouts have been recorded.");
                if (dto.Members.Count != circle.Members.Count)
                    return BadRequest("Members cannot be added or removed after payments or payouts have been recorded.");

                var inputIds = dto.Members.Select(m => m.Id).ToHashSet();
                if (circle.Members.Any(m => !inputIds.Contains(m.Id)))
                    return BadRequest("Every existing member must be included (by id) in the update.");

                foreach (var member in circle.Members)
                {
                    var input = dto.Members.First(m => m.Id == member.Id);

                    // العضو الذي استلم مقفل بالكامل
                    if (member.PayoutReceivedDate != null)
                    {
                        if (input.Name.Trim() != member.Name ||
                            NormalizePhone(input.PhoneNumber) != member.PhoneNumber ||
                            input.PayoutOrder != member.PayoutOrder ||
                            input.IsMe != member.IsMe)
                            return BadRequest($"Member '{member.Name}' has received the payout and is locked.");
                        continue;
                    }

                    member.Name = input.Name.Trim();
                    member.PhoneNumber = NormalizePhone(input.PhoneNumber);
                    member.PayoutOrder = input.PayoutOrder; // الترتيبات 1..N مضمونة، وترتيبات المستلمين ثابتة
                    member.IsMe = input.IsMe;
                }
            }
            else
            {
                // لا دفعات ولا استلام بعد: يمكن تعديل كل شيء وإضافة وحذف أعضاء
                circle.MonthlyAmount = dto.MonthlyAmount;
                circle.StartMonth = startMonth;

                var inputIds = dto.Members.Where(m => m.Id != null).Select(m => m.Id!.Value).ToHashSet();
                if (inputIds.Any(mid => circle.Members.All(m => m.Id != mid)))
                    return BadRequest("Member not found in this circle.");

                var toRemove = circle.Members.Where(m => !inputIds.Contains(m.Id)).ToList();
                foreach (var member in toRemove)
                    circle.Members.Remove(member);

                foreach (var input in dto.Members)
                {
                    var member = input.Id == null ? null : circle.Members.First(m => m.Id == input.Id);
                    if (member == null)
                    {
                        member = new CircleMember();
                        circle.Members.Add(member);
                    }

                    member.Name = input.Name.Trim();
                    member.PhoneNumber = NormalizePhone(input.PhoneNumber);
                    member.PayoutOrder = input.PayoutOrder;
                    member.IsMe = input.IsMe;
                }
            }

            // الاسم وموعد الدفع والمهلة قابلة للتعديل دائمًا (لا تغيّر أي مبالغ)
            circle.Name = dto.Name.Trim();
            circle.PaymentDueDay = dto.PaymentDueDay;
            circle.GracePeriodDays = dto.GracePeriodDays;

            await _context.SaveChangesAsync();

            var updated = await LoadCircle(id, userId, tracking: false);
            return Ok(BuildDetails(updated!, new SavingsCircleDetailsDto()));
        }

        // DELETE: api/SavingsCircle/5 (يحذف الأعضاء والدفعات معها؛ الواجهة تطلب تأكيدًا)
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteCircle(int id)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var circle = await _context.SavingsCircles
                .FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId);
            if (circle == null)
                return NotFound("Savings circle not found.");

            _context.SavingsCircles.Remove(circle);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // POST: api/SavingsCircle/5/payments → تسجيل دفعة عضو لشهر معيّن
        [HttpPost("{id:int}/payments")]
        public async Task<IActionResult> RecordPayment(int id, RecordCirclePaymentDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var circle = await LoadCircle(id, userId, tracking: true);
            if (circle == null)
                return NotFound("Savings circle not found.");

            var member = circle.Members.FirstOrDefault(m => m.Id == dto.MemberId);
            if (member == null)
                return NotFound("Member not found in this circle.");

            var monthsCount = circle.Members.Count;
            if (dto.MonthNumber < 1 || dto.MonthNumber > monthsCount)
                return BadRequest($"Month number must be between 1 and {monthsCount}.");

            if (member.Payments.Any(p => p.MonthNumber == dto.MonthNumber))
                return Conflict("This member has already paid for this month.");

            var dateError = ValidatePastDate(dto.PaidDate, out var paidDate);
            if (dateError != null)
                return BadRequest(dateError);

            member.Payments.Add(new CirclePayment
            {
                MonthNumber = dto.MonthNumber,
                Amount = circle.MonthlyAmount,
                PaidDate = paidDate
            });

            await _context.SaveChangesAsync();

            var updated = await LoadCircle(id, userId, tracking: false);
            return Ok(BuildDetails(updated!, new SavingsCircleDetailsDto()));
        }

        // DELETE: api/SavingsCircle/5/payments/9 → التراجع عن دفعة سُجّلت بالخطأ
        [HttpDelete("{id:int}/payments/{paymentId:int}")]
        public async Task<IActionResult> DeletePayment(int id, int paymentId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var circle = await LoadCircle(id, userId, tracking: true);
            if (circle == null)
                return NotFound("Savings circle not found.");

            var member = circle.Members.FirstOrDefault(m => m.Payments.Any(p => p.Id == paymentId));
            if (member == null)
                return NotFound("Payment not found in this circle.");

            var payment = member.Payments.First(p => p.Id == paymentId);

            // بعد صرف مبلغ الشهر، تُقفل دفعات ذلك الشهر
            var recipient = circle.Members.FirstOrDefault(m => m.PayoutOrder == payment.MonthNumber);
            if (recipient?.PayoutReceivedDate != null)
                return BadRequest("This month's payout has been received, so its payments are locked.");

            _context.CirclePayments.Remove(payment);
            await _context.SaveChangesAsync();

            var updated = await LoadCircle(id, userId, tracking: false);
            return Ok(BuildDetails(updated!, new SavingsCircleDetailsDto()));
        }

        // POST: api/SavingsCircle/5/members/3/payout → تسجيل استلام العضو لمبلغه
        [HttpPost("{id:int}/members/{memberId:int}/payout")]
        public async Task<IActionResult> RecordPayout(int id, int memberId, RecordCirclePayoutDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var circle = await LoadCircle(id, userId, tracking: true);
            if (circle == null)
                return NotFound("Savings circle not found.");

            var member = circle.Members.FirstOrDefault(m => m.Id == memberId);
            if (member == null)
                return NotFound("Member not found in this circle.");

            if (member.PayoutReceivedDate != null)
                return Conflict("This member has already received the payout.");

            // الاستلام بالترتيب: من قبله يجب أن يكونوا استلموا
            var waiting = circle.Members
                .Where(m => m.PayoutOrder < member.PayoutOrder && m.PayoutReceivedDate == null)
                .OrderBy(m => m.PayoutOrder)
                .FirstOrDefault();
            if (waiting != null)
                return BadRequest($"'{waiting.Name}' (turn {waiting.PayoutOrder}) must receive the payout first.");

            var dateError = ValidatePastDate(dto.ReceivedDate, out var receivedDate);
            if (dateError != null)
                return BadRequest(dateError);

            member.PayoutReceivedDate = receivedDate;
            await _context.SaveChangesAsync();

            // مسموح مع وجود متأخرين، مع تحذير بأسمائهم
            var unpaid = circle.Members
                .Where(m => m.Payments.All(p => p.MonthNumber != member.PayoutOrder))
                .Select(m => m.Name)
                .ToList();

            var updated = await LoadCircle(id, userId, tracking: false);
            var details = BuildDetails(updated!, new SavingsCircleDetailsDto());
            if (unpaid.Count > 0)
                details.Warnings.Add($"Payout recorded while {unpaid.Count} member(s) have not paid for this month: {string.Join(", ", unpaid)}.");

            return Ok(details);
        }

        // DELETE: api/SavingsCircle/5/members/3/payout → التراجع عن آخر استلام فقط
        [HttpDelete("{id:int}/members/{memberId:int}/payout")]
        public async Task<IActionResult> UndoPayout(int id, int memberId)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var circle = await LoadCircle(id, userId, tracking: true);
            if (circle == null)
                return NotFound("Savings circle not found.");

            var member = circle.Members.FirstOrDefault(m => m.Id == memberId);
            if (member == null)
                return NotFound("Member not found in this circle.");

            if (member.PayoutReceivedDate == null)
                return BadRequest("This member has not received the payout.");

            var lastReceived = circle.Members
                .Where(m => m.PayoutReceivedDate != null)
                .OrderByDescending(m => m.PayoutOrder)
                .First();
            if (lastReceived.Id != member.Id)
                return BadRequest("Only the most recent payout can be undone.");

            member.PayoutReceivedDate = null;
            await _context.SaveChangesAsync();

            var updated = await LoadCircle(id, userId, tracking: false);
            return Ok(BuildDetails(updated!, new SavingsCircleDetailsDto()));
        }

        // ===== دوال مساعدة =====

        private IQueryable<SavingsCircle> CirclesQuery(string userId) =>
            _context.SavingsCircles
                .Include(c => c.Members)
                    .ThenInclude(m => m.Payments)
                .Where(c => c.UserId == userId);

        private Task<SavingsCircle?> LoadCircle(int id, string userId, bool tracking)
        {
            var query = CirclesQuery(userId).Where(c => c.Id == id);
            if (!tracking)
                query = query.AsNoTracking();
            return query.FirstOrDefaultAsync();
        }

        private static bool IsStructureLocked(SavingsCircle circle) =>
            circle.Members.Any(m => m.Payments.Count > 0 || m.PayoutReceivedDate != null);

        // مكتملة = كل الأعضاء استلموا وكل الأقساط حُصّلت
        private static bool IsCompleted(SavingsCircle circle)
        {
            var n = circle.Members.Count;
            return n > 0 &&
                   circle.Members.All(m => m.PayoutReceivedDate != null) &&
                   circle.Members.Sum(m => m.Payments.Count) == n * n;
        }

        // يبني الملخص أو التفاصيل (التفاصيل ترث من الملخص)
        private static T BuildDetails<T>(SavingsCircle circle, T dto) where T : SavingsCircleSummaryDto
        {
            var today = DateTime.Today;
            var n = circle.Members.Count;
            var payoutAmount = circle.MonthlyAmount * n;
            var members = circle.Members.OrderBy(m => m.PayoutOrder).ToList();
            var me = members.FirstOrDefault(m => m.IsMe);

            var months = Enumerable.Range(1, n).Select(monthNumber =>
            {
                var month = circle.StartMonth.AddMonths(monthNumber - 1);
                var due = new DateTime(month.Year, month.Month, circle.PaymentDueDay);
                var graceEnd = due.AddDays(circle.GracePeriodDays);
                var recipient = members.First(m => m.PayoutOrder == monthNumber);

                var payments = members.Select(m =>
                {
                    var payment = m.Payments.FirstOrDefault(p => p.MonthNumber == monthNumber);
                    var status = payment != null ? "Paid"
                               : today <= due ? "Upcoming"
                               : today <= graceEnd ? "Grace"
                               : "Late";

                    return new CirclePaymentStatusDto
                    {
                        MemberId = m.Id,
                        MemberName = m.Name,
                        Status = status,
                        PaymentId = payment?.Id,
                        PaidDate = payment?.PaidDate
                    };
                }).ToList();

                return new CircleMonthDto
                {
                    MonthNumber = monthNumber,
                    Month = month,
                    DueDate = due,
                    GraceEndDate = graceEnd,
                    RecipientMemberId = recipient.Id,
                    RecipientName = recipient.Name,
                    PayoutReceived = recipient.PayoutReceivedDate != null,
                    PaidCount = payments.Count(p => p.Status == "Paid"),
                    Payments = payments
                };
            }).ToList();

            var monthsSinceStart = (today.Year - circle.StartMonth.Year) * 12 + today.Month - circle.StartMonth.Month + 1;

            var myPaid = me?.Payments.Sum(p => p.Amount) ?? 0;
            var myReceived = me?.PayoutReceivedDate != null ? payoutAmount : 0;

            dto.Id = circle.Id;
            dto.Name = circle.Name;
            dto.MonthlyAmount = circle.MonthlyAmount;
            dto.MembersCount = n;
            dto.PayoutAmount = payoutAmount;
            dto.StartMonth = circle.StartMonth;
            dto.CurrentMonthNumber = monthsSinceStart < 1 ? 0 : Math.Min(monthsSinceStart, n);
            dto.ReceivedCount = members.Count(m => m.PayoutReceivedDate != null);
            dto.LateCount = months.Sum(mo => mo.Payments.Count(p => p.Status == "Late"));
            dto.IsCompleted = IsCompleted(circle);
            dto.MyPayoutMonth = me == null ? null : circle.StartMonth.AddMonths(me.PayoutOrder - 1);
            dto.MyPayoutReceived = me?.PayoutReceivedDate != null;
            dto.MyBalance = myPaid - myReceived;

            if (dto is SavingsCircleDetailsDto details)
            {
                var totalCollected = members.Sum(m => m.Payments.Sum(p => p.Amount));

                details.PaymentDueDay = circle.PaymentDueDay;
                details.GracePeriodDays = circle.GracePeriodDays;
                details.IsStructureLocked = IsStructureLocked(circle);
                details.TotalCollected = totalCollected;
                details.TotalPaidOut = payoutAmount * details.ReceivedCount;
                details.UncollectedAmount = months
                    .Where(mo => mo.PayoutReceived)
                    .Sum(mo => (n - mo.PaidCount) * circle.MonthlyAmount);
                details.MyPaid = myPaid;
                details.MyReceived = myReceived;
                details.Months = months;
                details.Members = members.Select(m => new CircleMemberDto
                {
                    Id = m.Id,
                    Name = m.Name,
                    PhoneNumber = m.PhoneNumber,
                    PayoutOrder = m.PayoutOrder,
                    PayoutMonth = circle.StartMonth.AddMonths(m.PayoutOrder - 1),
                    IsMe = m.IsMe,
                    PayoutReceivedDate = m.PayoutReceivedDate,
                    IsLocked = m.PayoutReceivedDate != null,
                    PaidMonthsCount = m.Payments.Count
                }).ToList();
            }

            return dto;
        }

        private static string? ValidateCircleFields(SaveSavingsCircleDto dto)
        {
            if (dto.Name.Trim().Length == 0)
                return "Circle name is required.";

            if (decimal.Round(dto.MonthlyAmount, 3) != dto.MonthlyAmount)
                return "Monthly amount can have at most 3 decimal places.";

            if (dto.StartMonth < MinDate)
                return "Start month is required and must be after 2000-01-01.";

            return null;
        }

        private static string? ValidateMembers(List<CircleMemberInputDto> members)
        {
            if (members.Count < MinMembers || members.Count > MaxMembers)
                return $"A savings circle must have between {MinMembers} and {MaxMembers} members.";

            if (members.Any(m => m.Name.Trim().Length == 0))
                return "Every member must have a name.";

            if (members.Count(m => m.IsMe) > 1)
                return "Only one member can be marked as you (IsMe).";

            foreach (var m in members)
            {
                var phone = NormalizePhone(m.PhoneNumber);
                if (phone == null && !m.IsMe)
                    return $"Phone number is required for member '{m.Name.Trim()}'.";
                if (phone != null && !PhoneRegex.IsMatch(phone))
                    return $"Invalid phone number for member '{m.Name.Trim()}'. Use digits only, with an optional leading +.";
            }

            // كل دور من 1 إلى عدد الأعضاء يُستخدم مرة واحدة فقط
            var orders = members.Select(m => m.PayoutOrder).OrderBy(o => o).ToList();
            if (!orders.SequenceEqual(Enumerable.Range(1, members.Count)))
                return $"Payout orders must be unique and cover 1 to {members.Count}.";

            if (members.Where(m => m.Id != null).GroupBy(m => m.Id).Any(g => g.Count() > 1))
                return "The same member is listed more than once.";

            return null;
        }

        private static string? ValidatePastDate(DateTime value, out DateTime date)
        {
            date = (value.Kind == DateTimeKind.Utc ? value.ToLocalTime() : value).Date;

            if (date < MinDate)
                return "Date is required and must be after 2000-01-01.";
            if (date > DateTime.Today)
                return "Date cannot be in the future.";

            return null;
        }

        // يزيل المسافات والشرطات: "9123 4567" → "91234567"
        private static string? NormalizePhone(string? phone)
        {
            if (string.IsNullOrWhiteSpace(phone))
                return null;
            return phone.Replace(" ", "").Replace("-", "").Trim();
        }

        private static DateTime FirstOfMonth(DateTime value) => new(value.Year, value.Month, 1);
    }
}
