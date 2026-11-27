from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser

@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    list_display = ('username', 'email', 'full_name', 'role', 'location', 'is_staff')
    list_filter = ('role', 'is_staff', 'is_superuser')
    fieldsets = UserAdmin.fieldsets + (
        ('Craftly Profile Information', {
            'fields': ('full_name', 'role', 'bio', 'location', 'profile_picture')
        }),
    )
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('Craftly Profile Information', {
            'fields': ('email', 'full_name', 'role', 'bio', 'location', 'profile_picture')
        }),
    )
