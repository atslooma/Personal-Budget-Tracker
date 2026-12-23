using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonalBudgetTracker.API.Data;
using PersonalBudgetTracker.API.DTOs;
using PersonalBudgetTracker.API.Models;
using System.Linq.Expressions;
using System.Security.Claims;

namespace PersonalBudgetTracker.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController] // يستقبل طلبات API المتعلقة بالعمليات المالية ويتعامل معها
    [Authorize]     // يمنع الوصول دون JWT صالح، وكل مستخدم يرى معاملاته فقط
    public class TransactionController : ControllerBase
    {
        private static readonly DateTime MinDate = new(2000, 1, 1);

        private readonly ApplicationDbContext _context;

        public TransactionController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Transaction?type=Expense&search=coffee&categoryId=5&from=2026-12-01&to=2026-12-31&sortBy=amount&sortDir=desc
        [HttpGet]
        public async Task<IActionResult> GetTransactions([FromQuery] TransactionQueryDto query)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var transactions = _context.Transactions.Where(t => t.UserId == userId);

            // فلترة حسب النوع
            if (!string.IsNullOrWhiteSpace(query.Type))
            {
                var type = TransactionTypes.Normalize(query.Type);
                if (type == null)
                    return BadRequest("Invalid transaction type. Use Income or Expense.");

                transactions = transactions.Where(t => t.Type == type);
            }

            // فلترة حسب التصنيف
            if (query.CategoryId.HasValue)
                transactions = transactions.Where(t => t.CategoryId == query.CategoryId.Value);

            // فلترة حسب الفترة
            if (query.From.HasValue && query.To.HasValue && query.From.Value.Date > query.To.Value.Date)
                return BadRequest("'From' date must be before 'To' date.");

            if (query.From.HasValue)
            {
                var from = query.From.Value.Date;
                transactions = transactions.Where(t => t.Date >= from);
            }

            if (query.To.HasValue)
            {
                var toExclusive = query.To.Value.Date.AddDays(1);
                transactions = transactions.Where(t => t.Date < toExclusive);
            }

            // البحث في الوصف واسم التصنيف
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var search = query.Search.Trim();
                transactions = transactions.Where(t =>
                    t.Description.Contains(search) || t.Category!.Name.Contains(search));
            }

            // الترتيب: التاريخ (افتراضي) أو المبلغ، تنازلي (افتراضي) أو تصاعدي
            var ascending = string.Equals(query.SortDir, "asc", StringComparison.OrdinalIgnoreCase);
            var byAmount = string.Equals(query.SortBy, "amount", StringComparison.OrdinalIgnoreCase);

            if (!string.IsNullOrWhiteSpace(query.SortBy) && !byAmount &&
                !string.Equals(query.SortBy, "date", StringComparison.OrdinalIgnoreCase))
                return BadRequest("Invalid sortBy. Use date or amount.");

            if (!string.IsNullOrWhiteSpace(query.SortDir) && !ascending &&
                !string.Equals(query.SortDir, "desc", StringComparison.OrdinalIgnoreCase))
                return BadRequest("Invalid sortDir. Use asc or desc.");

            transactions = (byAmount, ascending) switch
            {
                (true, true)   => transactions.OrderBy(t => t.Amount).ThenByDescending(t => t.Id),
                (true, false)  => transactions.OrderByDescending(t => t.Amount).ThenByDescending(t => t.Id),
                (false, true)  => transactions.OrderBy(t => t.Date).ThenBy(t => t.Id),
                (false, false) => transactions.OrderByDescending(t => t.Date).ThenByDescending(t => t.Id)
            };

            var result = await transactions.Select(ToDto).ToListAsync();
            return Ok(result);
        }

        // GET: api/Transaction/5
        [HttpGet("{id}")]
        public async Task<IActionResult> GetTransaction(int id)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var transaction = await GetTransactionDto(id, userId);
            if (transaction == null)
                return NotFound("Transaction not found.");

            return Ok(transaction);
        }

        // POST: api/Transaction
        [HttpPost]
        public async Task<IActionResult> CreateTransaction(CreateTransactionDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var (error, type, date) = await ValidateAsync(dto, userId);
            if (error != null)
                return BadRequest(error);

            var transaction = new Transaction
            {
                Amount = dto.Amount,
                Type = type!,
                Description = dto.Description?.Trim() ?? string.Empty,
                Date = date,
                CategoryId = dto.CategoryId,
                UserId = userId
            };

            _context.Transactions.Add(transaction);
            await _context.SaveChangesAsync();

            var result = await GetTransactionDto(transaction.Id, userId);
            return CreatedAtAction(nameof(GetTransaction), new { id = transaction.Id }, result);
        }

        // PUT: api/Transaction/5
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateTransaction(int id, CreateTransactionDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var transaction = await _context.Transactions
                .FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);

            if (transaction == null)
                return NotFound("Transaction not found.");

            var (error, type, date) = await ValidateAsync(dto, userId);
            if (error != null)
                return BadRequest(error);

            transaction.Amount = dto.Amount;
            transaction.Type = type!;
            transaction.Description = dto.Description?.Trim() ?? string.Empty;
            transaction.Date = date;
            transaction.CategoryId = dto.CategoryId;

            await _context.SaveChangesAsync();

            return Ok(await GetTransactionDto(id, userId));
        }

        // DELETE: api/Transaction/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteTransaction(int id)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var transaction = await _context.Transactions
                .FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId);

            if (transaction == null)
                return NotFound("Transaction not found.");

            _context.Transactions.Remove(transaction);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // التحقق المشترك بين الإضافة والتعديل
        // يُرجع: رسالة الخطأ (أو null)، النوع بعد توحيده، والتاريخ بعد إزالة الوقت
        private async Task<(string? Error, string? Type, DateTime Date)> ValidateAsync(
            CreateTransactionDto dto, string userId)
        {
            // المبلغ: موجب وبحد أقصى 3 خانات عشرية (البيسة)
            if (dto.Amount <= 0)
                return ("Amount must be greater than zero.", null, default);

            if (decimal.Round(dto.Amount, 3) != dto.Amount)
                return ("Amount can have at most 3 decimal places.", null, default);

            // النوع
            var type = TransactionTypes.Normalize(dto.Type);
            if (type == null)
                return ("Invalid transaction type. Use Income or Expense.", null, default);

            // التاريخ: يُحفظ اليوم فقط بدون وقت، ولا يُقبل فارغ أو مستقبلي
            var date = (dto.Date.Kind == DateTimeKind.Utc ? dto.Date.ToLocalTime() : dto.Date).Date;

            if (date < MinDate)
                return ("Date is required and must be after 2000-01-01.", null, default);

            if (date > DateTime.Today)
                return ("Date cannot be in the future.", null, default);

            // التصنيف: يجب أن يكون للمستخدم نفسه ومن نفس نوع المعاملة
            var category = await _context.Categories
                .FirstOrDefaultAsync(c => c.Id == dto.CategoryId && c.UserId == userId);

            if (category == null)
                return ("Category not found.", null, default);

            if (category.Type != type)
                return ("Category type does not match transaction type.", null, default);

            return (null, type, date);
        }

        private Task<TransactionDto?> GetTransactionDto(int id, string userId) =>
            _context.Transactions
                .Where(t => t.Id == id && t.UserId == userId)
                .Select(ToDto)
                .FirstOrDefaultAsync();

        // تحويل المعاملة إلى DTO داخل الاستعلام نفسه (SQL)
        private static readonly Expression<Func<Transaction, TransactionDto>> ToDto = t => new TransactionDto
        {
            Id = t.Id,
            Amount = t.Amount,
            Type = t.Type,
            Description = t.Description,
            Date = t.Date,
            CategoryId = t.CategoryId,
            CategoryName = t.Category!.Name,
            CategoryNameEn = t.Category!.NameEn,
            CategoryIcon = t.Category!.Icon,
            CategoryDefaultKey = t.Category!.DefaultKey
        };
    }
}
