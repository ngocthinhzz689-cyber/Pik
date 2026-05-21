// using System.Text.Json.Serialization;
// using Microsoft.AspNetCore.Mvc;
// using PickMeet.Api.Services;

// namespace PickMeet.Api.Controllers;

// [ApiController]
// [Route("api/[controller]")]
// public class AuthController : ControllerBase
// {
//     private readonly IAuthService _authService;

//     public AuthController(IAuthService authService)
//     {
//         _authService = authService;
//     }

//     [HttpPost("login")]
//     public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken ct)
//     {
//         if (request == null || string.IsNullOrWhiteSpace(request.Email))
//         {
//             return BadRequest(new { success = false, message = "Email không được để trống" });
//         }

//         var (success, message, token, user) = await _authService.LoginAsync(request.Email, request.Password ?? "", ct);

//         if (!success)
//         {
//             return Ok(new { success = false, message });
//         }

//         return Ok(new { success = true, message, token, user });
//     }

//     [HttpPost("register")]
//     public async Task<IActionResult> Register([FromBody] RegisterRequest request, CancellationToken ct)
//     {
//         if (request == null)
//         {
//             return BadRequest(new { success = false, message = "Dữ liệu không hợp lệ" });
//         }

//         var (success, message, token, user) = await _authService.RegisterAsync(
//             request.FullName ?? "",
//             request.Email ?? "",
//             request.Phone ?? "",
//             request.Password ?? "",
//             request.Level,
//             ct);

//         if (!success)
//         {
//             return Ok(new { success = false, message });
//         }

//         return Ok(new { success = true, message, token, user });
//     }

//     [HttpPost("forgot-password")]
//     public IActionResult ForgotPassword()
//     {
//         return StatusCode(501, new { success = false, message = "Chức năng đang phát triển" });
//     }

//     [HttpPost("reset-password")]
//     public IActionResult ResetPassword()
//     {
//         return StatusCode(501, new { success = false, message = "Chức năng đang phát triển" });
//     }
// }

// public class LoginRequest
// {
//     [JsonPropertyName("email")]
//     public string? Email { get; set; }

//     [JsonPropertyName("password")]
//     public string? Password { get; set; }
// }

// public class RegisterRequest
// {
//     [JsonPropertyName("full_name")]
//     public string? FullName { get; set; }

//     [JsonPropertyName("email")]
//     public string? Email { get; set; }

//     [JsonPropertyName("phone")]
//     public string? Phone { get; set; }

//     [JsonPropertyName("password")]
//     public string? Password { get; set; }

//     [JsonPropertyName("level")]
//     public string? Level { get; set; }
// }

using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc;
using PickMeet.Api.Services;

namespace PickMeet.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.Email))
        {
            return BadRequest(new { success = false, message = "Email không được để trống" });
        }

        var (success, message, token, user) = await _authService.LoginAsync(request.Email, request.Password ?? "", ct);

        if (!success)
        {
            return Ok(new { success = false, message });
        }

        return Ok(new { success = true, message, token, user });
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request, CancellationToken ct)
    {
        if (request == null)
        {
            return BadRequest(new { success = false, message = "Dữ liệu không hợp lệ" });
        }

        var (success, message, token, user) = await _authService.RegisterAsync(
            request.FullName ?? "",
            request.Email ?? "",
            request.Phone ?? "",
            request.Password ?? "",
            request.Level,
            request.Gender,
            request.DateOfBirth,
            ct);

        if (!success)
        {
            return Ok(new { success = false, message });
        }

        return Ok(new { success = true, message, token, user });
    }

    [HttpPost("forgot-password")]
    public IActionResult ForgotPassword()
    {
        return StatusCode(501, new { success = false, message = "Chức năng đang phát triển" });
    }

    [HttpPost("reset-password")]
    public IActionResult ResetPassword()
    {
        return StatusCode(501, new { success = false, message = "Chức năng đang phát triển" });
    }
}

public class LoginRequest
{
    [JsonPropertyName("email")]
    public string? Email { get; set; }

    [JsonPropertyName("password")]
    public string? Password { get; set; }
}

public class RegisterRequest
{
    [JsonPropertyName("full_name")]
    public string? FullName { get; set; }

    [JsonPropertyName("email")]
    public string? Email { get; set; }

    [JsonPropertyName("phone")]
    public string? Phone { get; set; }

    [JsonPropertyName("password")]
    public string? Password { get; set; }

    [JsonPropertyName("level")]
    public string? Level { get; set; }

    [JsonPropertyName("gender")]
    public string? Gender { get; set; }

    [JsonPropertyName("date_of_birth")]
    public DateTime? DateOfBirth { get; set; }
}