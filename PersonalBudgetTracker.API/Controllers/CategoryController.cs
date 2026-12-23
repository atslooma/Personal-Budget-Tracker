using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonalBudgetTracker.API.Data;
using PersonalBudgetTracker.API.DTOs;
using PersonalBudgetTracker.API.Models;
using System.Security.Claims;

namespace PersonalBudgetTracker.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize] // لا يصل إليه إلا المستخدم المسجّل دخوله، وكل مستخدم يرى تصنيفاته فقط
    public class CategoryController : ControllerBase
    {
        private const string DefaultIcon = "🏷️";

        private readonly ApplicationDbContext _context;

        public CategoryController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Category            → كل التصنيفات
        // GET: api/Category?type=Expense → تصنيفات المصروفات فقط
        [HttpGet]
        public async Task<IActionResult> GetCategories([FromQuery] string? type)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var query = _context.Categories.Where(c => c.UserId == userId);

            if (!string.IsNullOrWhiteSpace(type))
            {
                var normalizedType = TransactionTypes.Normalize(type);
                if (normalizedType == null)
                    return BadRequest("Invalid category type. Use Income or Expense.");

                query = query.Where(c => c.Type == normalizedType);
            }

            var categories = await query
                .OrderBy(c => c.Type)
                .ThenBy(c => c.Name)
                .Select(c => new CategoryDto
                {
                    Id = c.Id,
                    Name = c.Name,
                    NameEn = c.NameEn,
                    Type = c.Type,
                    Icon = c.Icon,
                    DefaultKey = c.DefaultKey,
                    TransactionCount = _context.Transactions.Count(t => t.CategoryId == c.Id)
                })
                .ToListAsync();

            return Ok(categories);
        }

        // GET: api/Category/5
        [HttpGet("{id}")]
        public async Task<IActionResult> GetCategory(int id)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var category = await GetCategoryDto(id, userId);
            if (category == null)
                return NotFound("Category not found.");

            return Ok(category);
        }

        // POST: api/Category
        [HttpPost]
        public async Task<IActionResult> CreateCategory(CreateCategoryDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var type = TransactionTypes.Normalize(dto.Type);
            if (type == null)
                return BadRequest("Invalid category type. Use Income or Expense.");

            var name = dto.Name.Trim();
            if (name.Length == 0)
                return BadRequest("Category name is required.");

            // لا يُسمح بتصنيفين بنفس الاسم ونفس النوع لنفس المستخدم
            if (await NameExists(userId, name, type, excludeId: null))
                return Conflict("A category with the same name and type already exists.");

            var category = new Category
            {
                Name = name,
                NameEn = NormalizeNameEn(dto.NameEn),
                Type = type,
                Icon = string.IsNullOrWhiteSpace(dto.Icon) ? DefaultIcon : dto.Icon.Trim(),
                UserId = userId
            };

            _context.Categories.Add(category);
            await _context.SaveChangesAsync();

            var result = await GetCategoryDto(category.Id, userId);
            return CreatedAtAction(nameof(GetCategory), new { id = category.Id }, result);
        }

        // PUT: api/Category/5
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCategory(int id, CreateCategoryDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var existingCategory = await _context.Categories
                .FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId);

            if (existingCategory == null)
                return NotFound("Category not found.");

            var type = TransactionTypes.Normalize(dto.Type);
            if (type == null)
                return BadRequest("Invalid category type. Use Income or Expense.");

            var name = dto.Name.Trim();
            if (name.Length == 0)
                return BadRequest("Category name is required.");

            // إذا كانت الفئة عليها معاملات، لا نسمح بتغيير نوعها حتى لا تتعارض بيانات المعاملات
            if (existingCategory.Type != type)
            {
                var hasTransactions = await _context.Transactions
                    .AnyAsync(t => t.CategoryId == id && t.UserId == userId);

                if (hasTransactions)
                    return BadRequest("Cannot change category type because it has transactions.");
            }

            if (await NameExists(userId, name, type, excludeId: id))
                return Conflict("A category with the same name and type already exists.");

            // إذا غيّر المستخدم اسم تصنيف افتراضي، يصبح اسمه هو المعروض بدل الترجمة
            if (existingCategory.DefaultKey != null && existingCategory.Name != name)
                existingCategory.DefaultKey = null;

            existingCategory.Name = name;
            existingCategory.NameEn = NormalizeNameEn(dto.NameEn);
            existingCategory.Type = type;
            if (!string.IsNullOrWhiteSpace(dto.Icon))
                existingCategory.Icon = dto.Icon.Trim();

            await _context.SaveChangesAsync();

            return Ok(await GetCategoryDto(id, userId));
        }

        // DELETE: api/Category/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCategory(int id)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (userId == null)
                return Unauthorized();

            var category = await _context.Categories
                .FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId);

            if (category == null)
                return NotFound("Category not found.");

            // يفحص هل توجد معاملات مالية مرتبطة بهذه الفئة. إذا وُجدت، يمنع حذفها.
            var hasTransactions = await _context.Transactions
                .AnyAsync(t => t.CategoryId == id && t.UserId == userId);

            if (hasTransactions)
                return BadRequest("Cannot delete a category that has transactions.");

            _context.Categories.Remove(category);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private Task<CategoryDto?> GetCategoryDto(int id, string userId) =>
            _context.Categories
                .Where(c => c.Id == id && c.UserId == userId)
                .Select(c => new CategoryDto
                {
                    Id = c.Id,
                    Name = c.Name,
                    NameEn = c.NameEn,
                    Type = c.Type,
                    Icon = c.Icon,
                    DefaultKey = c.DefaultKey,
                    TransactionCount = _context.Transactions.Count(t => t.CategoryId == c.Id)
                })
                .FirstOrDefaultAsync();

        private static string? NormalizeNameEn(string? nameEn) =>
            string.IsNullOrWhiteSpace(nameEn) ? null : nameEn.Trim();

        private Task<bool> NameExists(string userId, string name, string type, int? excludeId) =>
            _context.Categories.AnyAsync(c =>
                c.UserId == userId &&
                c.Type == type &&
                c.Name == name &&
                (excludeId == null || c.Id != excludeId));
    }
}
