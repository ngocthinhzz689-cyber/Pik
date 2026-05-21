using Microsoft.AspNetCore.Mvc;
using PickMeet.Api.Data;

namespace PickMeet.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProfileController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IWebHostEnvironment _env;

    public ProfileController(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _env = env;
    }

    /// <summary>
    /// Upload profile avatar for a user.
    /// POST /api/Profile/{userId}/avatar
    /// </summary>
    [HttpPost("{userId:int}/avatar")]
    public async Task<IActionResult> UploadAvatar(int userId, IFormFile file, CancellationToken ct)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No file uploaded" });

        var user = await _db.Users.FindAsync(new object[] { userId }, ct);
        if (user == null) return NotFound();

        var webRoot = _env.WebRootPath;
        if (string.IsNullOrWhiteSpace(webRoot))
        {
            webRoot = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
        }

        var uploadRoot = Path.Combine(webRoot, "uploads", "avatars");
        Directory.CreateDirectory(uploadRoot);

        var ext = Path.GetExtension(file.FileName);
        var fileName = $"{Guid.NewGuid():N}{ext}";
        var filePath = Path.Combine(uploadRoot, fileName);

        await using (var stream = System.IO.File.Create(filePath))
        {
            await file.CopyToAsync(stream, ct);
        }

        var relativeUrl = $"/uploads/avatars/{fileName}";
        user.AvatarUrl = relativeUrl;
        await _db.SaveChangesAsync(ct);

        return Ok(new { avatarUrl = relativeUrl });
    }
}

