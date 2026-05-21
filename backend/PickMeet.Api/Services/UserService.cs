using Microsoft.EntityFrameworkCore;
using PickMeet.Api.Data;
using PickMeet.Api.Models;

namespace PickMeet.Api.Services;

public interface IUserService
{
    Task UpdateLocationAsync(int userId, double latitude, double longitude, CancellationToken ct = default);
    Task<User?> GetProfileAsync(int userId, CancellationToken ct = default);
}

public class UserService : IUserService
{
    private readonly AppDbContext _db;

    public UserService(AppDbContext db)
    {
        _db = db;
    }

    public async Task UpdateLocationAsync(int userId, double latitude, double longitude, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.UserId == userId, ct);
        if (user == null)
        {
            throw new InvalidOperationException("User not found");
        }

        user.Latitude = latitude;
        user.Longitude = longitude;

        user.IsLookingForMatch = true;

        await _db.SaveChangesAsync(ct);
    }

    public Task<User?> GetProfileAsync(int userId, CancellationToken ct = default)
    {
        return _db.Users.FirstOrDefaultAsync(u => u.UserId == userId, ct);
    }


}

