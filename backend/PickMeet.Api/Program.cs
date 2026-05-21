using Microsoft.EntityFrameworkCore;
using PickMeet.Api.Data;
using PickMeet.Api.Hubs;
using PickMeet.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddSignalR();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// --- CẤU HÌNH CORS CHUẨN CHO SIGNALR ---
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:8081", "http://127.0.0.1:8081", "http://localhost:19006")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials(); // Bắt buộc để SignalR hoạt động
    });
});

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IProfileCompletionService, ProfileCompletionService>();
builder.Services.AddScoped<IMatchService, MatchService>();
builder.Services.AddScoped<ICourtService, CourtService>();
builder.Services.AddScoped<IChatService, ChatService>();
builder.Services.AddScoped<ISwipeMatchService, SwipeMatchService>();

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();

app.UseStaticFiles();

// Kích hoạt CORS với Policy vừa tạo
app.UseCors("AllowReactApp");

app.Use(async (context, next) =>
{
    try
    {
        await next();
    }
    catch (Exception ex)
    {
        context.Response.StatusCode = 500;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsJsonAsync(new { success = false, message = ex.Message });
    }
});

app.MapControllers();
app.MapHub<MatchHub>("/matchHub");

app.Run();