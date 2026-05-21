using Microsoft.AspNetCore.Mvc;
using PickMeet.Api.DTOs;
using PickMeet.Api.Services;

namespace PickMeet.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UserController : ControllerBase
{
    private readonly IUserService _userService;

    public UserController(IUserService userService)
    {
        _userService = userService;
    }

    // ================== CHỨC NĂNG CẬP NHẬT VỊ TRÍ ĐỂ GHÉP KÈO ==================
    [HttpPut("{id:int}/location")]
    public async Task<IActionResult> UpdateLocation(int id, [FromBody] UpdateLocationRequestDto dto, CancellationToken ct)
    {
        try
        {
            await _userService.UpdateLocationAsync(id, dto.Latitude, dto.Longitude, ct);
            return Ok(new { success = true, message = "Cập nhật vị trí thành công, đã bật trạng thái sẵn sàng ghép trận." });
        }
        catch (Exception ex)
        {
            return BadRequest(new { success = false, message = ex.Message });
        }
    }
    // =========================================================================

    [HttpGet("{id:int}")]
    public async Task<ActionResult<UserProfileResponseDto>> GetProfile(int id, CancellationToken ct)
    {
        var user = await _userService.GetProfileAsync(id, ct);
        if (user == null)
        {
            return NotFound(new { success = false, message = "Không tìm thấy thông tin người dùng." });
        }

        var resp = new UserProfileResponseDto
        {
            UserId = user.UserId,
            FullName = user.FullName,
            Email = user.Email,
            Level = user.Level,
            Latitude = user.Latitude,
            Longitude = user.Longitude,
            IsLookingForMatch = user.IsLookingForMatch
        };

        return Ok(resp);
    }
}