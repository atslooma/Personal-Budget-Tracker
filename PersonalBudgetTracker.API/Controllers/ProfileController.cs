using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using PersonalBudgetTracker.API.DTOs;
using PersonalBudgetTracker.API.Models;

namespace PersonalBudgetTracker.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize] // كل مستخدم يرى ويعدّل ملفه الشخصي فقط (حسب الـ JWT)
    public class ProfileController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;

        public ProfileController(UserManager<ApplicationUser> userManager)
        {
            _userManager = userManager;
        }

        // GET: api/Profile
        [HttpGet]
        public async Task<IActionResult> GetProfile()
        {
            var user = await _userManager.GetUserAsync(User);
            if (user == null)
                return Unauthorized();

            return Ok(ToDto(user));
        }

        // PUT: api/Profile
        [HttpPut]
        public async Task<IActionResult> UpdateProfile(UpdateProfileDto dto)
        {
            var user = await _userManager.GetUserAsync(User);
            if (user == null)
                return Unauthorized();

            var statusError = EmploymentStatuses.Validate(dto.EmploymentStatus, dto.CustomJobTitle);
            if (statusError != null)
                return BadRequest(statusError);

            var status = EmploymentStatuses.NormalizeStatus(dto.EmploymentStatus);

            user.FullName = dto.FullName.Trim();
            user.Age = dto.Age;
            user.EmploymentStatus = status;
            user.CustomJobTitle = EmploymentStatuses.NormalizeCustomTitle(status, dto.CustomJobTitle);

            var result = await _userManager.UpdateAsync(user);
            if (!result.Succeeded)
                return BadRequest(result.Errors);

            return Ok(ToDto(user));
        }

        private static ProfileDto ToDto(ApplicationUser user) => new()
        {
            Email = user.Email ?? string.Empty,
            FullName = user.FullName,
            Age = user.Age,
            EmploymentStatus = user.EmploymentStatus,
            CustomJobTitle = user.CustomJobTitle
        };
    }
}
