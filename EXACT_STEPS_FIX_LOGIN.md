## 🔐 EXACT STEPS TO FIX LOGIN ERROR

### Error You're Getting
```
POST https://ritkzerlbgaritjcxvdi.supabase.co/auth/v1/token?grant_type=password 400 (Bad Request)
```

---

## ✅ STEP 1: Open Supabase Dashboard

1. Go to: https://app.supabase.com
2. Login with your Supabase account
3. Select your project (ritkzerlbgaritjcxvdi)
4. Click **Authentication** in left sidebar
5. Click **Users** tab

---

## ✅ STEP 2: Create HR User

1. Click **Add User** button (top right)
2. Fill in:
   - **Email:** `hr@company.com`
   - **Password:** `HR@12345`
   - **Confirm Password:** `HR@12345`
3. **IMPORTANT:** Check the box "Auto Confirm User"
4. Click **Create User** button
5. Wait for success message

---

## ✅ STEP 3: Add HR User Metadata

1. In the users list, click on `hr@company.com`
2. Scroll down to **User Metadata** section
3. Click the **Edit** button (pencil icon)
4. Clear any existing content
5. Paste this exactly:
```json
{
  "name": "HR User",
  "role": "hr",
  "department": "Human Resources",
  "jobTitle": "HR Manager"
}
```
6. Click **Save** button
7. Wait for success message

---

## ✅ STEP 4: Create Manager User

1. Click **Add User** button
2. Fill in:
   - **Email:** `manager@company.com`
   - **Password:** `Manager@12345`
   - **Confirm Password:** `Manager@12345`
3. **IMPORTANT:** Check "Auto Confirm User"
4. Click **Create User** button
5. Wait for success message

---

## ✅ STEP 5: Add Manager User Metadata

1. Click on `manager@company.com` in the list
2. Scroll to **User Metadata**
3. Click **Edit**
4. Clear existing content
5. Paste this exactly:
```json
{
  "name": "Manager User",
  "role": "manager",
  "department": "Engineering",
  "jobTitle": "Engineering Manager"
}
```
6. Click **Save**
7. Wait for success message

---

## ✅ STEP 6: Create Admin User

1. Click **Add User** button
2. Fill in:
   - **Email:** `admin@company.com`
   - **Password:** `Admin@12345`
   - **Confirm Password:** `Admin@12345`
3. **IMPORTANT:** Check "Auto Confirm User"
4. Click **Create User** button
5. Wait for success message

---

## ✅ STEP 7: Add Admin User Metadata

1. Click on `admin@company.com` in the list
2. Scroll to **User Metadata**
3. Click **Edit**
4. Clear existing content
5. Paste this exactly:
```json
{
  "name": "Admin User",
  "role": "admin",
  "department": "Administration",
  "jobTitle": "System Administrator"
}
```
6. Click **Save**
7. Wait for success message

---

## ✅ STEP 8: Verify Users Created

1. Go back to Users list
2. You should see 3 users:
   - `hr@company.com`
   - `manager@company.com`
   - `admin@company.com`
3. For each user, verify:
   - "Confirmed at" column has a timestamp (not empty)
   - Click user and verify metadata is set

---

## ✅ STEP 9: Test Login

1. Go to your application: `http://localhost:5173`
2. Click **Login** button
3. Enter:
   - **Email:** `hr@company.com`
   - **Password:** `HR@12345`
4. Click **Login**
5. **Expected:** You should see the HR Dashboard (`/hr/dashboard`)

---

## ✅ STEP 10: Test Other Users

### Test Manager:
1. Click **Logout**
2. Click **Login**
3. Enter:
   - **Email:** `manager@company.com`
   - **Password:** `Manager@12345`
4. Click **Login**
5. **Expected:** You should see Manager Dashboard (`/manager/dashboard`)

### Test Admin:
1. Click **Logout**
2. Click **Login**
3. Enter:
   - **Email:** `admin@company.com`
   - **Password:** `Admin@12345`
4. Click **Login**
5. **Expected:** You should see Admin Dashboard (`/admin/dashboard`)

---

## 📋 Credentials Summary

```
HR USER
Email: hr@company.com
Password: HR@12345
Dashboard: /hr/dashboard

MANAGER USER
Email: manager@company.com
Password: Manager@12345
Dashboard: /manager/dashboard

ADMIN USER
Email: admin@company.com
Password: Admin@12345
Dashboard: /admin/dashboard
```

---

## ⚠️ Important Notes

1. **Auto Confirm User** - MUST be checked ✅
   - If not checked, user won't be confirmed
   - Login will fail with 400 error

2. **User Metadata** - MUST be added
   - Must include "role" field
   - Role determines which dashboard user sees

3. **Confirmed At** - Must have timestamp
   - If empty, user is not confirmed
   - Login will fail

4. **Password** - Minimum 6 characters
   - Can use simple passwords for testing

5. **Email** - Must be valid format
   - Example: `hr@company.com`

---

## 🐛 Troubleshooting

### Still Getting 400 Error?

**Check 1: User Exists**
- Go to Supabase Dashboard
- Authentication → Users
- Verify user is in the list

**Check 2: User is Confirmed**
- Click on user
- Look for "Confirmed at" column
- Should have a timestamp (not empty)
- If empty, user is not confirmed
- Solution: Delete user and create again with "Auto Confirm User" checked

**Check 3: Metadata is Set**
- Click on user
- Scroll to "User Metadata"
- Should show: `{"name": "...", "role": "hr", ...}`
- If empty, add metadata

**Check 4: Password is Correct**
- Verify you're using exact password
- Check for typos
- Passwords are case-sensitive

**Check 5: Browser Console**
- Open DevTools (F12)
- Go to Console tab
- Look for error messages
- Screenshot and check error details

---

## ✅ Final Checklist

- [ ] Opened Supabase Dashboard
- [ ] Went to Authentication → Users
- [ ] Created HR user with "Auto Confirm User" checked
- [ ] Added HR user metadata with role: "hr"
- [ ] Created Manager user with "Auto Confirm User" checked
- [ ] Added Manager user metadata with role: "manager"
- [ ] Created Admin user with "Auto Confirm User" checked
- [ ] Added Admin user metadata with role: "admin"
- [ ] Verified all 3 users show in list
- [ ] Verified "Confirmed at" has timestamp for each user
- [ ] Tested login with HR credentials
- [ ] Verified redirected to /hr/dashboard
- [ ] Tested login with Manager credentials
- [ ] Tested login with Admin credentials
- [ ] All logins working correctly

---

## 🎉 Success!

If you followed all steps correctly, login should now work! 🚀

You can now:
1. ✅ Login as HR
2. ✅ Create employees
3. ✅ Upload documents
4. ✅ Test all features
5. ✅ Deploy to production

---

**Need help?** Check the troubleshooting section above!
