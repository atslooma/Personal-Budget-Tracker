using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using PersonalBudgetTracker.API.Data;
using PersonalBudgetTracker.API.DTOs;
using PersonalBudgetTracker.API.Models;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Principal;
using System.Text;
namespace PersonalBudgetTracker.API.Controllers

{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly IConfiguration _configuration;
        private readonly ApplicationDbContext _context;

        public AuthController(
     UserManager<ApplicationUser> userManager, IConfiguration configuration, ApplicationDbContext context)
        {
            _userManager = userManager;

            _configuration = configuration;

            _context = context;
        }
        [HttpPost("register")]
        public async Task<IActionResult> Register(RegisterDto model)
        {
            // التحقق من المسمى الوظيفي (اختياري، و"Other" يتطلب كتابة المسمى)
            var statusError = EmploymentStatuses.Validate(model.EmploymentStatus, model.CustomJobTitle);
            if (statusError != null)
            {
                return BadRequest(statusError);
            }

            var status = EmploymentStatuses.NormalizeStatus(model.EmploymentStatus);

            var user = new ApplicationUser
            {
                UserName = model.Email,
                Email = model.Email,
                FullName = model.FullName.Trim(),
                Age = model.Age,
                EmploymentStatus = status,
                CustomJobTitle = EmploymentStatuses.NormalizeCustomTitle(status, model.CustomJobTitle)
            };

            // إنشاء المستخدم وتصنيفاته الافتراضية معًا: إما أن ينجح الاثنان أو لا يُحفظ شيء
            await using var dbTransaction = await _context.Database.BeginTransactionAsync();

            var result = await _userManager.CreateAsync(user, model.Password);

            if (!result.Succeeded)
            {
                return BadRequest(result.Errors);
            }

            _context.Categories.AddRange(DefaultCategories.CreateFor(user.Id));
            await _context.SaveChangesAsync();

            await dbTransaction.CommitAsync();

            return Ok("User created successfully");
        }


        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginDto model)
        {
            var user = await _userManager.FindByEmailAsync(model.Email);

            if (user == null)
            {
                return Unauthorized("Invalid email or password");
            }

            var result = await _userManager.CheckPasswordAsync(user, model.Password);

            if (!result)
            {
                return Unauthorized("Invalid email or password");
            }


            var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!));
            var claims = new[]
            {
             new Claim(ClaimTypes.NameIdentifier, user.Id),
             new Claim(ClaimTypes.Email, user.Email!)
            };

            var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256);



            var token = new JwtSecurityToken(
              issuer: _configuration["Jwt:Issuer"],
              audience: _configuration["Jwt:Audience"],
              claims: claims,
              expires: DateTime.UtcNow.AddDays(1),
              signingCredentials: credentials
              );


            var tokenString = new JwtSecurityTokenHandler().WriteToken(token);

            return Ok(new
            {
                token = tokenString
            });
        }
        [Authorize]
        [HttpGet("test")]
        public IActionResult Test()
        {
            return Ok("JWT is working");
        }
    }
}



//المستخدم سيرسل لنا:
//Email
//Password
//والـ AuthController سيأخذ هذه البيانات ويرسلها إلى:
//UserManager
//Identity
//AspNetUsers