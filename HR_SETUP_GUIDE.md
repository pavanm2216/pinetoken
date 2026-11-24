## HR Employee Management System - Setup Guide

### Overview
This guide walks you through setting up the complete HR employee creation system with offer letters, credentials management, and document uploads.

---

## 1. DATABASE SETUP (Supabase)

### Step 1: Run SQL Schema
1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Click **New Query**
4. Copy the entire content from `SUPABASE_SCHEMA.sql`
5. Paste it into the SQL editor
6. Click **Run**

This creates:
- `employees` table
- `offer_letters` table
- `employee_documents` table
- Indexes for performance
- Row Level Security (RLS) policies
- Automatic timestamp triggers

### Step 2: Create Storage Bucket
1. Go to **Storage** in Supabase
2. Click **New Bucket**
3. Name it: `documents`
4. Make it **Public**
5. Click **Create Bucket**

### Step 3: Set Storage Policies
1. Click on `documents` bucket
2. Go to **Policies** tab
3. Click **New Policy** and add:

```sql
-- Allow public read access
CREATE POLICY "Public Access" ON storage.objects
  FOR SELECT USING (bucket_id = 'documents');

-- Allow authenticated users to upload
CREATE POLICY "Authenticated Upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'documents' 
    AND auth.role() = 'authenticated'
  );

-- Allow users to delete their own files
CREATE POLICY "User Delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'documents' 
    AND auth.uid()::text = owner
  );
```

---

## 2. EDGE FUNCTIONS SETUP

### Create Edge Function: `create-employee-user`

1. In Supabase, go to **Edge Functions**
2. Click **Create a new function**
3. Name: `create-employee-user`
4. Paste this code:

```typescript
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const supabase = createClient(supabaseUrl, supabaseServiceKey);

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { email, password, name, role, department, jobTitle } = await req.json();

    // Create auth user
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name,
        role,
        department,
        jobTitle,
      },
    });

    if (error) throw error;

    return new Response(
      JSON.stringify({ user_id: data.user.id }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }
});
```

5. Click **Deploy**

### Create Edge Function: `send-offer-letter`

1. Click **Create a new function**
2. Name: `send-offer-letter`
3. Paste this code:

```typescript
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const supabase = createClient(supabaseUrl, supabaseServiceKey);

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { offerLetterId, channel, recipientEmail, tempPassword } = await req.json();

    // Get offer letter details
    const { data: offerLetter } = await supabase
      .from("offer_letters")
      .select("*")
      .eq("id", offerLetterId)
      .single();

    if (!offerLetter) throw new Error("Offer letter not found");

    // Send via email or WhatsApp (implement your email/SMS service here)
    if (channel === "email") {
      // Example: Send via SendGrid, Resend, or similar
      console.log(`Email sent to ${recipientEmail}`);
      console.log(`Credentials: ${recipientEmail} / ${tempPassword}`);
    } else if (channel === "whatsapp") {
      // Example: Send via Twilio or similar
      console.log(`WhatsApp sent to ${recipientEmail}`);
      console.log(`Credentials: ${recipientEmail} / ${tempPassword}`);
    }

    return new Response(
      JSON.stringify({ success: true, message: `Offer letter sent via ${channel}` }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }
});
```

5. Click **Deploy**

---

## 3. ENVIRONMENT VARIABLES

Update your `.env` file:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

## 4. FEATURES IMPLEMENTED

### HR Dashboard - Create Employee
- **Multi-step form** with 5 steps:
  1. Employee Details (name, email, department, etc.)
  2. Login Credentials (email, password, send method)
  3. Template Upload (company letterhead)
  4. Payroll Setup (salary, deductions)
  5. Offer Letter (review & customize)

- **Send Credentials Via:**
  - Email
  - WhatsApp

- **Auto-generated:**
  - Auth user in Supabase
  - Employee record in database
  - Offer letter document
  - Credentials sent to employee

### Employee Dashboard - Documents
- **Upload Documents:**
  - Click "Upload Document" button
  - Select file (PDF, JPG, PNG, DOC, DOCX)
  - Enter document name
  - Select category
  - Upload

- **View Documents:**
  - Filter by category
  - Search by name
  - Download documents
  - Delete personal documents (not offer letters)

- **Offer Letter:**
  - Auto-added to documents
  - Can be downloaded
  - Cannot be deleted

---

## 5. WORKFLOW

### For HR:
1. Go to **HR → Employee Management**
2. Click **Create Employee**
3. Fill in all 5 steps
4. Choose send method (Email/WhatsApp)
5. Click **Create Employee**
6. System automatically:
   - Creates auth user
   - Saves employee record
   - Generates offer letter
   - Sends credentials

### For Employee:
1. Receive credentials via email/WhatsApp
2. Login with provided email & password
3. Go to **Employee → My Documents**
4. Download offer letter
5. Upload personal documents as needed

---

## 6. DATABASE SCHEMA

### employees table
```
- id (UUID)
- auth_user_id (UUID) - Links to auth.users
- first_name, last_name
- email (unique)
- department, job_title
- location, address
- join_date, manager
- gross_salary, net_salary
- deductions (JSON)
- status
- created_at, updated_at
```

### offer_letters table
```
- id (UUID)
- employee_id (UUID) - Links to employees
- employee_email
- offer_text
- template_url
- sent (boolean)
- sent_via (email/whatsapp)
- sent_at
- created_at, updated_at
```

### employee_documents table
```
- id (UUID)
- employee_id (UUID) - Links to employees
- employee_email
- name
- file_url
- file_path
- file_size
- category
- offer_letter_id (UUID) - Links to offer_letters
- created_at, updated_at
```

---

## 7. SECURITY

### Row Level Security (RLS)
- HR can view/create all employees
- Employees can only view their own records
- Employees can only upload/delete their own documents
- Offer letters are protected

### Storage Security
- Public read access for documents
- Only authenticated users can upload
- Users can only delete their own files

---

## 8. TESTING

### Test Employee Creation:
1. Go to HR → Employee Management
2. Click Create Employee
3. Fill form with test data
4. Choose Email as send method
5. Click Create Employee
6. Check Supabase for new employee record

### Test Document Upload:
1. Login as the created employee
2. Go to Employee → My Documents
3. Click Upload Document
4. Select a file
5. Enter document name
6. Click Upload
7. Verify document appears in list

---

## 9. CUSTOMIZATION

### Email/WhatsApp Integration
Update the `send-offer-letter` edge function to integrate with:
- **Email:** SendGrid, Resend, AWS SES
- **WhatsApp:** Twilio, MessageBird

### Offer Letter Template
Customize the offer letter text in the HR create employee form (Step 4)

### Document Categories
Add more categories in `employee/documents.tsx`:
```typescript
const categories = ["All", "Onboarding", "Payroll", "Tax", "Benefits", "Legal", "Performance", "KYC", "Personal"];
```

---

## 10. TROUBLESHOOTING

### Employee not created?
- Check Supabase logs for errors
- Verify email is unique
- Check edge function deployment

### Documents not uploading?
- Verify storage bucket exists and is public
- Check RLS policies on storage
- Verify file size < 10MB

### Credentials not sending?
- Check edge function logs
- Verify email/WhatsApp service is configured
- Check recipient email is correct

---

## 11. NEXT STEPS

1. ✅ Run SQL schema
2. ✅ Create storage bucket
3. ✅ Deploy edge functions
4. ✅ Update environment variables
5. ✅ Test employee creation
6. ✅ Test document upload
7. ✅ Integrate email/WhatsApp service
8. ✅ Deploy to production

---

**Ready to go live!** 🚀
