## 🔐 QUICK FIX - LOGIN ERROR

### ❌ Error You're Getting
```
POST https://ritkzerlbgaritjcxvdi.supabase.co/auth/v1/token?grant_type=password 400 (Bad Request)
```

### ✅ Solution: Create Users in Supabase

---

## 🚀 STEP-BY-STEP (5 Minutes)

### Step 1: Open Supabase Dashboard
```
https://app.supabase.com
↓
Select your project
↓
Click "Authentication" in left sidebar
```

### Step 2: Go to Users Tab
```
Click "Users" tab
↓
You should see empty list or existing users
```

### Step 3: Create HR User
```
Click "Add User" button
↓
Email: hr@company.com
Password: HR@12345
Confirm: HR@12345
✅ Check "Auto Confirm User"
↓
Click "Create User"
```

### Step 4: Add HR Metadata
```
Click on "hr@company.com" user
↓
Scroll down to "User Metadata"
↓
Click "Edit" (pencil icon)
↓
Paste this:
{
  "name": "HR User",
  "role": "hr",
  "department": "Human Resources",
  "jobTitle": "HR Manager"
}
↓
Click "Save"
```

### Step 5: Create Manager User
```
Click "Add User" button
↓
Email: manager@company.com
Password: Manager@12345
Confirm: Manager@12345
✅ Check "Auto Confirm User"
↓
Click "Create User"
```

### Step 6: Add Manager Metadata
```
Click on "manager@company.com" user
↓
Scroll to "User Metadata"
↓
Click "Edit"
↓
Paste this:
{
  "name": "Manager User",
  "role": "manager",
  "department": "Engineering",
  "jobTitle": "Engineering Manager"
}
↓
Click "Save"
```

### Step 7: Create Admin User
```
Click "Add User" button
↓
Email: admin@company.com
Password: Admin@12345
Confirm: Admin@12345
✅ Check "Auto Confirm User"
↓
Click "Create User"
```

### Step 8: Add Admin Metadata
```
Click on "admin@company.com" user
↓
Scroll to "User Metadata"
↓
Click "Edit"
↓
Paste this:
{
  "name": "Admin User",
  "role": "admin",
  "department": "Administration",
  "jobTitle": "System Administrator"
}
↓
Click "Save"
```

---

## 🧪 Test Login

### Step 1: Go to Your App
```
http://localhost:5173
```

### Step 2: Click Login

### Step 3: Enter HR Credentials
```
Email: hr@company.com
Password: HR@12345
↓
Click Login
↓
✅ Should see /hr/dashboard
```

### Step 4: Test Manager
```
Logout
↓
Email: manager@company.com
Password: Manager@12345
↓
Click Login
↓
✅ Should see /manager/dashboard
```

### Step 5: Test Admin
```
Logout
↓
Email: admin@company.com
Password: Admin@12345
↓
Click Login
↓
✅ Should see /admin/dashboard
```

---

## ✅ Verification

After creating users, verify:

```
☐ Go to Supabase Dashboard
☐ Authentication → Users
☐ See 3 users:
  ☐ hr@company.com
  ☐ manager@company.com
  ☐ admin@company.com
☐ Click each user
☐ Verify "Confirmed at" has timestamp
☐ Verify metadata has role
☐ Test login with each user
☐ Verify correct dashboard
```

---

## 🎯 Credentials

```
HR
Email: hr@company.com
Password: HR@12345

MANAGER
Email: manager@company.com
Password: Manager@12345

ADMIN
Email: admin@company.com
Password: Admin@12345
```

---

## ⚠️ Important

1. **Auto Confirm User** - MUST be checked ✅
2. **User Metadata** - MUST include role
3. **Password** - Min 6 characters
4. **Email** - Must be valid
5. **Confirmed At** - Must have timestamp

---

## 🐛 If Still Getting Error

1. Check user exists in Supabase
2. Check "Confirmed at" is not empty
3. Check metadata has role
4. Try creating user again
5. Check browser console for errors

---

## 🎉 Done!

After these steps, login should work! 🚀
