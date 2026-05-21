// using Microsoft.EntityFrameworkCore;
// using PickMeet.Api.Models;

// namespace PickMeet.Api.Data;

// public class AppDbContext : DbContext
// {
//     public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
//     {
//     }

//     public DbSet<User> Users => Set<User>();
//     public DbSet<UserAvailability> UserAvailabilities => Set<UserAvailability>();
//     public DbSet<UserRanking> UserRankings => Set<UserRanking>();
//     public DbSet<MatchRequest> MatchRequests => Set<MatchRequest>();
//     public DbSet<Match> Matches => Set<Match>();
//     public DbSet<MatchParticipant> MatchParticipants => Set<MatchParticipant>();
//     public DbSet<MatchChatMessage> MatchChat => Set<MatchChatMessage>();
//     public DbSet<Court> Courts => Set<Court>();
//     public DbSet<CourtSchedule> CourtSchedules => Set<CourtSchedule>();
//     public DbSet<CourtBooking> CourtBookings => Set<CourtBooking>();
//     public DbSet<UserRecommendation> UserRecommendations => Set<UserRecommendation>();
//     public DbSet<UserLike> UserLikes => Set<UserLike>();

//     protected override void OnModelCreating(ModelBuilder modelBuilder)
//     {
//         modelBuilder.Entity<User>(b =>
//         {
//             b.ToTable("Users");
//             b.HasKey(x => x.UserId);
//             b.Property(x => x.UserId).HasColumnName("user_id");
//             b.Property(x => x.FullName).HasColumnName("full_name");
//             b.Property(x => x.Email).HasColumnName("email");
//             b.Property(x => x.Phone).HasColumnName("phone");
//             b.Property(x => x.AvatarUrl).HasColumnName("avatar_url");
//             b.Property(x => x.Interests).HasColumnName("interests");
//             b.Property(x => x.Level).HasColumnName("level");
//             b.Property(x => x.Latitude).HasColumnName("latitude");
//             b.Property(x => x.Longitude).HasColumnName("longitude");
//             b.Property(x => x.IsLookingForMatch).HasColumnName("is_looking_for_match");
//             b.Property(x => x.Status).HasColumnName("status");
//             b.Property(x => x.RoleId).HasColumnName("role_id");
//             b.Property(x => x.PasswordHash).HasColumnName("password_hash");
//             b.Property(x => x.CreatedAt).HasColumnName("created_at");
//         });

//         modelBuilder.Entity<UserAvailability>(b =>
//         {
//             b.ToTable("User_Availability");
//             b.HasKey(x => x.AvailabilityId);
//             b.Property(x => x.AvailabilityId).HasColumnName("availability_id");
//             b.Property(x => x.UserId).HasColumnName("user_id");
//             b.Property(x => x.DayOfWeek).HasColumnName("day_of_week");
//             b.Property(x => x.StartTime).HasColumnName("start_time");
//             b.Property(x => x.EndTime).HasColumnName("end_time");
//         });

//         modelBuilder.Entity<UserRanking>(b =>
//         {
//             b.ToTable("User_Rankings");
//             b.HasKey(x => x.RankingId);
//             b.Property(x => x.RankingId).HasColumnName("ranking_id");
//             b.Property(x => x.UserId).HasColumnName("user_id");
//             b.Property(x => x.Region).HasColumnName("region");
//             b.Property(x => x.Level).HasColumnName("level");
//             b.Property(x => x.Points).HasColumnName("points");
//         });

//         modelBuilder.Entity<MatchRequest>(b =>
//         {
//             b.ToTable("Match_Requests");
//             b.HasKey(x => x.RequestId);
//             b.Property(x => x.RequestId).HasColumnName("request_id");
//             b.Property(x => x.UserId).HasColumnName("user_id");
//             b.Property(x => x.PreferredLevel).HasColumnName("preferred_level");
//             b.Property(x => x.MaxDistanceKm).HasColumnName("max_distance_km");
//             b.Property(x => x.PreferredTime).HasColumnName("preferred_time");
//             b.Property(x => x.Status).HasColumnName("status");
//             b.Property(x => x.CreatedAt).HasColumnName("created_at");
//             b.Property(x => x.MatchId).HasColumnName("match_id");
//         });

//         modelBuilder.Entity<Match>(b =>
//         {
//             b.ToTable("Matches");
//             b.HasKey(x => x.MatchId);
//             b.Property(x => x.MatchId).HasColumnName("match_id");
//             b.Property(x => x.HostUserId).HasColumnName("host_user_id");
//             b.Property(x => x.CourtId).HasColumnName("court_id");
//             b.Property(x => x.MatchDate).HasColumnName("match_date");
//             b.Property(x => x.StartTime).HasColumnName("start_time");
//             b.Property(x => x.EndTime).HasColumnName("end_time");
//             b.Property(x => x.RequiredPlayers).HasColumnName("required_players");
//             b.Property(x => x.LevelMin).HasColumnName("level_min");
//             b.Property(x => x.LevelMax).HasColumnName("level_max");
//             b.Property(x => x.Status).HasColumnName("status");
//             b.Property(x => x.CreatedAt).HasColumnName("created_at");
//         });

//         modelBuilder.Entity<MatchParticipant>(b =>
//         {
//             b.ToTable("Match_Participants");
//             b.HasKey(x => x.Id);
//             b.Property(x => x.Id).HasColumnName("id");
//             b.Property(x => x.MatchId).HasColumnName("match_id");
//             b.Property(x => x.UserId).HasColumnName("user_id");
//             b.Property(x => x.Role).HasColumnName("role");
//             b.Property(x => x.JoinTime).HasColumnName("join_time");
//         });

//         modelBuilder.Entity<MatchChatMessage>(b =>
//         {
//             b.ToTable("Match_Chat");
//             b.HasKey(x => x.MessageId);
//             b.Property(x => x.MessageId).HasColumnName("message_id");
//             b.Property(x => x.MatchId).HasColumnName("match_id");
//             b.Property(x => x.UserId).HasColumnName("user_id");
//             b.Property(x => x.Message).HasColumnName("message");
//             b.Property(x => x.SentAt).HasColumnName("sent_at");
//         });

//         modelBuilder.Entity<Court>(b =>
//         {
//             b.ToTable("Courts");
//             b.HasKey(x => x.CourtId);
//             b.Property(x => x.CourtId).HasColumnName("court_id");
//             b.Property(x => x.CourtName).HasColumnName("court_name");
//             b.Property(x => x.Address).HasColumnName("address");
//             b.Property(x => x.Lat).HasColumnName("lat");
//             b.Property(x => x.Lng).HasColumnName("lng");
//         });

//         modelBuilder.Entity<CourtSchedule>(b =>
//         {
//             b.ToTable("Court_Schedules");
//             b.HasKey(x => x.ScheduleId);
//             b.Property(x => x.ScheduleId).HasColumnName("schedule_id");
//             b.Property(x => x.CourtId).HasColumnName("court_id");
//             b.Property(x => x.Date).HasColumnName("date");
//             b.Property(x => x.StartTime).HasColumnName("start_time");
//             b.Property(x => x.EndTime).HasColumnName("end_time");
//             b.Property(x => x.IsAvailable).HasColumnName("is_available");
//         });

//         modelBuilder.Entity<CourtBooking>(b =>
//         {
//             b.ToTable("Court_Bookings");
//             b.HasKey(x => x.BookingId);
//             b.Property(x => x.BookingId).HasColumnName("booking_id");
//             b.Property(x => x.UserId).HasColumnName("user_id");
//             b.Property(x => x.CourtId).HasColumnName("court_id");
//             b.Property(x => x.MatchId).HasColumnName("match_id");
//             b.Property(x => x.BookingDate).HasColumnName("booking_date");
//             b.Property(x => x.StartTime).HasColumnName("start_time");
//             b.Property(x => x.EndTime).HasColumnName("end_time");
//         });

//         modelBuilder.Entity<UserRecommendation>(b =>
//         {
//             b.ToTable("User_Recommendations");
//             b.HasKey(x => x.Id);
//             b.Property(x => x.Id).HasColumnName("id");
//             b.Property(x => x.UserId).HasColumnName("user_id");
//             b.Property(x => x.ReferenceType).HasColumnName("reference_type");
//             b.Property(x => x.RecommendedItemId).HasColumnName("recommended_item_id");
//             b.Property(x => x.ItemType).HasColumnName("item_type");
//             b.Property(x => x.CreatedAt).HasColumnName("created_at");
//         });

//         modelBuilder.Entity<UserLike>(b =>
//         {
//             b.ToTable("User_Likes");
//             b.HasKey(x => x.LikeId);
//             b.Property(x => x.LikeId).HasColumnName("like_id");
//             b.Property(x => x.FromUserId).HasColumnName("from_user_id");
//             b.Property(x => x.ToUserId).HasColumnName("to_user_id");
//             b.Property(x => x.Action).HasColumnName("action");
//             b.Property(x => x.CreatedAt).HasColumnName("created_at");
//             b.HasIndex(x => new { x.FromUserId, x.ToUserId }).IsUnique();
//         });
//     }
// }

using Microsoft.EntityFrameworkCore;
using PickMeet.Api.Models;

namespace PickMeet.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<UserAvailability> UserAvailabilities => Set<UserAvailability>();
    public DbSet<UserRanking> UserRankings => Set<UserRanking>();
    public DbSet<MatchRequest> MatchRequests => Set<MatchRequest>();
    public DbSet<Match> Matches => Set<Match>();
    public DbSet<MatchParticipant> MatchParticipants => Set<MatchParticipant>();
    public DbSet<MatchChatMessage> MatchChat => Set<MatchChatMessage>();
    public DbSet<Court> Courts => Set<Court>();
    public DbSet<CourtSchedule> CourtSchedules => Set<CourtSchedule>();
    public DbSet<CourtBooking> CourtBookings => Set<CourtBooking>();
    public DbSet<UserRecommendation> UserRecommendations => Set<UserRecommendation>();
    public DbSet<UserLike> UserLikes => Set<UserLike>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Map tên bảng và khóa chính chuẩn xác với SQL Server, EF Core sẽ tự động map tên cột
        modelBuilder.Entity<User>(b => { b.ToTable("Users"); b.HasKey(x => x.UserId); });
        modelBuilder.Entity<UserAvailability>(b => { b.ToTable("UserAvailabilities"); b.HasKey(x => x.AvailabilityId); });
        modelBuilder.Entity<UserRanking>(b => { b.ToTable("UserRankings"); b.HasKey(x => x.RankingId); });
        modelBuilder.Entity<MatchRequest>(b => { b.ToTable("MatchRequests"); b.HasKey(x => x.RequestId); });
        modelBuilder.Entity<Match>(b => { b.ToTable("Matches"); b.HasKey(x => x.MatchId); });
        modelBuilder.Entity<MatchParticipant>(b => { b.ToTable("MatchParticipants"); b.HasKey(x => x.Id); });
        modelBuilder.Entity<MatchChatMessage>(b => { b.ToTable("MatchChatMessages"); b.HasKey(x => x.MessageId); });
        modelBuilder.Entity<Court>(b => { b.ToTable("Courts"); b.HasKey(x => x.CourtId); });
        modelBuilder.Entity<CourtSchedule>(b => { b.ToTable("CourtSchedules"); b.HasKey(x => x.ScheduleId); });
        modelBuilder.Entity<CourtBooking>(b => { b.ToTable("CourtBookings"); b.HasKey(x => x.BookingId); });
        modelBuilder.Entity<UserRecommendation>(b => { b.ToTable("UserRecommendations"); b.HasKey(x => x.Id); });

        modelBuilder.Entity<UserLike>(b =>
        {
            b.ToTable("UserLikes");
            b.HasKey(x => x.LikeId);
            b.HasIndex(x => new { x.FromUserId, x.ToUserId }).IsUnique();
        });
    }
}