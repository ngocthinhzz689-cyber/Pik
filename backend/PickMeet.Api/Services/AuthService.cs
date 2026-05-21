// using System.Text.Json.Serialization;
// using Microsoft.EntityFrameworkCore;
// using PickMeet.Api.Data;
// using PickMeet.Api.Models;

// namespace PickMeet.Api.Services;

// public interface IAuthService
// {
//     Task<(bool Success, string Message, string? Token, AuthUserDto? User)> LoginAsync(string email, string password, CancellationToken ct = default);
//     Task<(bool Success, string Message, string? Token, AuthUserDto? User)> RegisterAsync(string fullName, string email, string phone, string password, string? level, CancellationToken ct = default);
// }

// public class AuthUserDto
// {
//     [JsonPropertyName("user_id")]
//     public int UserId { get; set; }

//     [JsonPropertyName("full_name")]
//     public string FullName { get; set; } = null!;

//     [JsonPropertyName("email")]
//     public string? Email { get; set; }

//     [JsonPropertyName("phone")]
//     public string? Phone { get; set; }

//     [JsonPropertyName("avatar_url")]
//     public string? AvatarUrl { get; set; }

//     [JsonPropertyName("level")]
//     public string? Level { get; set; }

//     [JsonPropertyName("status")]
//     public string Status { get; set; } = "active";

//     [JsonPropertyName("role_id")]
//     public int? RoleId { get; set; }
// }

// public class AuthService : IAuthService
// {
//     private readonly AppDbContext _db;

//     public AuthService(AppDbContext db)
//     {
//         _db = db;
//     }

//     public async Task<(bool Success, string Message, string? Token, AuthUserDto? User)> LoginAsync(string email, string password, CancellationToken ct = default)
//     {
//         if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
//         {
//             return (false, "Email và mật khẩu không được để trống", null, null);
//         }

//         var user = await _db.Users
//             .FirstOrDefaultAsync(u => u.Email != null && u.Email.Trim().ToLower() == email.Trim().ToLower(), ct);

//         if (user == null)
//         {
//             return (false, "Email hoặc mật khẩu không đúng", null, null);
//         }

//         if (string.IsNullOrEmpty(user.PasswordHash))
//         {
//             return (false, "Tài khoản chưa được thiết lập mật khẩu", null, null);
//         }

//         if (!BCrypt.Net.BCrypt.Verify(password, user.PasswordHash))
//         {
//             return (false, "Email hoặc mật khẩu không đúng", null, null);
//         }

//         var token = $"pm_{user.UserId}_{Guid.NewGuid():N}";
//         var userDto = MapToAuthUserDto(user);
//         return (true, "Đăng nhập thành công", token, userDto);
//     }

//     public async Task<(bool Success, string Message, string? Token, AuthUserDto? User)> RegisterAsync(string fullName, string email, string phone, string password, string? level, CancellationToken ct = default)
//     {
//         if (string.IsNullOrWhiteSpace(fullName))
//         {
//             return (false, "Họ tên không được để trống", null, null);
//         }
//         if (string.IsNullOrWhiteSpace(email))
//         {
//             return (false, "Email không được để trống", null, null);
//         }
//         if (string.IsNullOrWhiteSpace(phone))
//         {
//             return (false, "Số điện thoại không được để trống", null, null);
//         }
//         if (string.IsNullOrWhiteSpace(password) || password.Length < 6)
//         {
//             return (false, "Mật khẩu phải có ít nhất 6 ký tự", null, null);
//         }

//         var exists = await _db.Users
//             .AnyAsync(u => u.Email != null && u.Email.Trim().ToLower() == email.Trim().ToLower(), ct);
//         if (exists)
//         {
//             return (false, "Email đã được sử dụng", null, null);
//         }

//         exists = await _db.Users
//             .AnyAsync(u => u.Phone != null && u.Phone.Trim() == phone.Trim(), ct);
//         if (exists)
//         {
//             return (false, "Số điện thoại đã được sử dụng", null, null);
//         }

//         var passwordHash = BCrypt.Net.BCrypt.HashPassword(password);

//         var user = new User
//         {
//             FullName = fullName.Trim(),
//             Email = email.Trim().ToLower(),
//             Phone = phone.Trim(),
//             PasswordHash = passwordHash,
//             Level = level ?? "3.0",
//             Status = "active",
//             RoleId = null,
//             CreatedAt = DateTime.UtcNow,
//             IsLookingForMatch = false
//         };

//         _db.Users.Add(user);
//         await _db.SaveChangesAsync(ct);

//         var token = $"pm_{user.UserId}_{Guid.NewGuid():N}";
//         var userDto = MapToAuthUserDto(user);
//         return (true, "Đăng ký thành công", token, userDto);
//     }

//     private static AuthUserDto MapToAuthUserDto(User u)
//     {
//         return new AuthUserDto
//         {
//             UserId = u.UserId,
//             FullName = u.FullName,
//             Email = u.Email,
//             Phone = u.Phone,
//             AvatarUrl = u.AvatarUrl,
//             Level = u.Level,
//             Status = u.Status ?? "active",
//             RoleId = u.RoleId
//         };
//     }
// }

using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using PickMeet.Api.Data;
using PickMeet.Api.Models;

namespace PickMeet.Api.Services;

public interface IAuthService
{
    Task<(bool Success, string Message, string? Token, AuthUserDto? User)> LoginAsync(string email, string password, CancellationToken ct = default);
    Task<(bool Success, string Message, string? Token, AuthUserDto? User)> RegisterAsync(string fullName, string email, string phone, string password, string? level, string? gender, DateTime? dateOfBirth, CancellationToken ct = default);
}

public class AuthUserDto
{
    [JsonPropertyName("user_id")]
    public int UserId { get; set; }

    [JsonPropertyName("full_name")]
    public string FullName { get; set; } = null!;

    [JsonPropertyName("email")]
    public string? Email { get; set; }

    [JsonPropertyName("phone")]
    public string? Phone { get; set; }

    [JsonPropertyName("avatar_url")]
    public string? AvatarUrl { get; set; }

    [JsonPropertyName("level")]
    public string? Level { get; set; }

    [JsonPropertyName("gender")]
    public string? Gender { get; set; }

    [JsonPropertyName("date_of_birth")]
    public DateTime? DateOfBirth { get; set; }

    [JsonPropertyName("status")]
    public string Status { get; set; } = "active";

    [JsonPropertyName("role_id")]
    public int? RoleId { get; set; }
}

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;

    public AuthService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<(bool Success, string Message, string? Token, AuthUserDto? User)> LoginAsync(string email, string password, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            return (false, "Email và mật khẩu không được để trống", null, null);
        }

        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.Email != null && u.Email.Trim().ToLower() == email.Trim().ToLower(), ct);

        if (user == null)
        {
            return (false, "Email hoặc mật khẩu không đúng", null, null);
        }

        if (string.IsNullOrEmpty(user.PasswordHash))
        {
            return (false, "Tài khoản chưa được thiết lập mật khẩu", null, null);
        }

        if (!BCrypt.Net.BCrypt.Verify(password, user.PasswordHash))
        {
            return (false, "Email hoặc mật khẩu không đúng", null, null);
        }

        var token = $"pm_{user.UserId}_{Guid.NewGuid():N}";
        var userDto = MapToAuthUserDto(user);
        return (true, "Đăng nhập thành công", token, userDto);
    }

    public async Task<(bool Success, string Message, string? Token, AuthUserDto? User)> RegisterAsync(string fullName, string email, string phone, string password, string? level, string? gender, DateTime? dateOfBirth, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(fullName))
        {
            return (false, "Họ tên không được để trống", null, null);
        }
        if (string.IsNullOrWhiteSpace(email))
        {
            return (false, "Email không được để trống", null, null);
        }
        if (string.IsNullOrWhiteSpace(phone))
        {
            return (false, "Số điện thoại không được để trống", null, null);
        }
        if (string.IsNullOrWhiteSpace(password) || password.Length < 6)
        {
            return (false, "Mật khẩu phải có ít nhất 6 ký tự", null, null);
        }

        var exists = await _db.Users
            .AnyAsync(u => u.Email != null && u.Email.Trim().ToLower() == email.Trim().ToLower(), ct);
        if (exists)
        {
            return (false, "Email đã được sử dụng", null, null);
        }

        exists = await _db.Users
            .AnyAsync(u => u.Phone != null && u.Phone.Trim() == phone.Trim(), ct);
        if (exists)
        {
            return (false, "Số điện thoại đã được sử dụng", null, null);
        }

        var passwordHash = BCrypt.Net.BCrypt.HashPassword(password);

        var user = new User
        {
            FullName = fullName.Trim(),
            Email = email.Trim().ToLower(),
            Phone = phone.Trim(),
            PasswordHash = passwordHash,
            Level = level ?? "3.0",
            Gender = gender,
            DateOfBirth = dateOfBirth,
            Status = "active",
            RoleId = null,
            CreatedAt = DateTime.UtcNow,
            IsLookingForMatch = false
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        var token = $"pm_{user.UserId}_{Guid.NewGuid():N}";
        var userDto = MapToAuthUserDto(user);
        return (true, "Đăng ký thành công", token, userDto);
    }

    private static AuthUserDto MapToAuthUserDto(User u)
    {
        return new AuthUserDto
        {
            UserId = u.UserId,
            FullName = u.FullName,
            Email = u.Email,
            Phone = u.Phone,
            AvatarUrl = u.AvatarUrl,
            Level = u.Level,
            Gender = u.Gender,
            DateOfBirth = u.DateOfBirth,
            Status = u.Status ?? "active",
            RoleId = u.RoleId
        };
    }
}