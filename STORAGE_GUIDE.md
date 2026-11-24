## 📦 DOCUMENT STORAGE IN SUPABASE - COMPLETE GUIDE

### 🎯 Overview

Documents are now stored in **Supabase Storage** (not in database). The database only stores metadata (file path, URL, size, etc.).

---

## 📁 Storage Bucket Structure

```
documents/ (Public Bucket)
├── offer-letters/
│   └── {employee_id}/
│       ├── 1704067200000-offer.pdf
│       └── 1704067300000-offer-updated.pdf
│
└── employee-docs/
    └── {employee_id}/
        ├── 1704067400000-passport.pdf
        ├── 1704067500000-aadhaar.pdf
        └── 1704067600000-driving-license.pdf
```

---

## 🔄 How It Works

### Upload Flow

```
1. Employee selects file
   ↓
2. Frontend uploads to storage bucket
   Path: documents/employee-docs/{employee_id}/{timestamp}-{filename}
   ↓
3. Storage returns public URL
   URL: https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/documents/...
   ↓
4. Frontend saves metadata to database
   - file_url (public URL)
   - file_path (storage path)
   - file_size (in KB)
   - category (document type)
   - employee_id (owner)
   - employee_email (for RLS)
   ↓
5. Document appears in employee's list
```

### Download Flow

```
1. Employee views My Documents
   ↓
2. Frontend queries database (filtered by employee_email)
   ↓
3. Frontend displays documents with download links
   ↓
4. User clicks download
   ↓
5. Browser downloads file from storage URL
```

### Delete Flow

```
1. Employee clicks delete
   ↓
2. Frontend deletes from storage bucket
   Using file_path: documents/employee-docs/{employee_id}/{timestamp}-{filename}
   ↓
3. Frontend deletes from database
   ↓
4. Document removed from list
```

---

## 📊 Database vs Storage

### Database (employee_documents table)
Stores metadata:
- id (UUID)
- employee_id (who owns it)
- employee_email (for RLS)
- name (document name)
- **file_url** (public URL from storage)
- **file_path** (path in storage bucket)
- file_size (in KB)
- category (document type)
- created_at, updated_at

### Storage (documents bucket)
Stores actual files:
- Offer letters: `offer-letters/{employee_id}/{timestamp}-{filename}`
- Employee docs: `employee-docs/{employee_id}/{timestamp}-{filename}`
- Public access (anyone can read)
- Authenticated upload (only logged-in users)
- User delete (only owner or HR)

---

## 🔐 Security

### Storage Policies

1. **Public Access**
   - Anyone can read files
   - No authentication needed
   - Good for downloading documents

2. **Authenticated Upload**
   - Only logged-in users can upload
   - Prevents anonymous uploads
   - Prevents spam

3. **User Delete**
   - Users can only delete their own files
   - HR can delete any file
   - Offer letters protected (can't delete from storage)

### Database RLS Policies

1. **Employees**
   - Can only see their own documents
   - Can only upload their own documents
   - Can only delete their own documents (not offer letters)

2. **HR**
   - Can see all documents
   - Can upload documents for employees
   - Can delete any document

---

## 📝 File Paths

### Offer Letter
```
Path: offer-letters/{employee_id}/{timestamp}-offer.pdf
Example: offer-letters/550e8400-e29b-41d4-a716-446655440000/1704067200000-offer.pdf
URL: https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/documents/offer-letters/550e8400-e29b-41d4-a716-446655440000/1704067200000-offer.pdf
```

### Employee Document
```
Path: employee-docs/{employee_id}/{timestamp}-{name}.{ext}
Example: employee-docs/550e8400-e29b-41d4-a716-446655440000/1704067400000-passport.pdf
URL: https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/documents/employee-docs/550e8400-e29b-41d4-a716-446655440000/1704067400000-passport.pdf
```

---

## 🚀 Implementation

### Step 1: Run SQL
```
1. Go to Supabase SQL Editor
2. Copy SQL_WITH_STORAGE_READY.sql
3. Paste and Run
4. Verify tables and bucket created
```

### Step 2: Verify Storage Bucket
```
1. Go to Supabase Storage
2. You should see "documents" bucket
3. It should be Public
4. Click on it to verify
```

### Step 3: Test Upload
```
1. Login as employee
2. Go to My Documents
3. Click Upload Document
4. Select file
5. Enter name and category
6. Click Upload
7. Verify file appears in list
```

### Step 4: Test Download
```
1. Click download button
2. File downloads to computer
3. Verify file is correct
```

### Step 5: Test Delete
```
1. Click delete button
2. Confirm deletion
3. File removed from list
4. Verify file deleted from storage
```

---

## 📊 Storage Limits

### Supabase Free Tier
- **Storage:** 1 GB
- **Bandwidth:** 2 GB/month
- **File Size:** No limit per file

### Supabase Pro Tier
- **Storage:** 100 GB
- **Bandwidth:** 200 GB/month
- **File Size:** No limit per file

---

## 🔧 Code Integration

### Upload Document
```typescript
import { uploadEmployeeDocument } from '@/lib/supabase-hr';

const file = e.target.files[0];
const result = await uploadEmployeeDocument(
  employeeId,
  employeeEmail,
  file,
  documentName,
  category
);
// Returns: { id, file_url, file_path, ... }
```

### Download Document
```typescript
// File URL is stored in database
// Just use the file_url directly
<a href={document.file_url} download>
  Download {document.name}
</a>
```

### Delete Document
```typescript
import { deleteEmployeeDocument } from '@/lib/supabase-hr';

await deleteEmployeeDocument(documentId, filePath);
// Deletes from storage AND database
```

---

## 📋 File Types Supported

```
Documents:
- PDF (.pdf)
- Word (.doc, .docx)
- Excel (.xls, .xlsx)
- PowerPoint (.ppt, .pptx)

Images:
- JPG (.jpg, .jpeg)
- PNG (.png)
- GIF (.gif)

Others:
- Text (.txt)
- CSV (.csv)
```

---

## 🎯 Best Practices

1. **Use Timestamps**
   - Prevents filename conflicts
   - Allows multiple versions
   - Example: `1704067200000-passport.pdf`

2. **Organize by Employee**
   - Easier to manage
   - Better security
   - Example: `employee-docs/{employee_id}/...`

3. **Store Metadata in Database**
   - File URL for easy access
   - File path for deletion
   - File size for display
   - Category for filtering

4. **Use Public URLs**
   - Easier for downloads
   - No authentication needed
   - Good for sharing

5. **Protect Offer Letters**
   - Can't be deleted by employees
   - Only HR can delete
   - Always available

---

## 🐛 Troubleshooting

### File Not Uploading?
1. Check file size (should be < 100 MB)
2. Check file type (supported formats)
3. Check storage bucket exists
4. Check RLS policies
5. Check browser console for errors

### File Not Downloading?
1. Check file URL is correct
2. Check file exists in storage
3. Check storage policies
4. Check browser console for errors

### File Not Deleting?
1. Check if user is owner
2. Check if offer letter (can't delete)
3. Check RLS policies
4. Check browser console for errors

### Storage Bucket Not Showing?
1. Go to Supabase Storage
2. Click "New Bucket"
3. Name: documents
4. Public: Yes
5. Create

---

## 📞 Support

### For Storage Issues
→ Check Supabase Storage section

### For Upload Issues
→ Check browser console

### For Download Issues
→ Check file URL

### For Delete Issues
→ Check RLS policies

---

## ✅ Verification Checklist

- [ ] SQL executed successfully
- [ ] Tables created (employees, offer_letters, employee_documents)
- [ ] Storage bucket created (documents)
- [ ] Storage bucket is public
- [ ] Storage policies created
- [ ] RLS policies created
- [ ] Test upload works
- [ ] Test download works
- [ ] Test delete works
- [ ] Offer letter protected

---

## 🎉 Summary

Documents are now:
- ✅ Stored in Supabase Storage
- ✅ Organized by employee
- ✅ Publicly accessible
- ✅ Secure with RLS
- ✅ Easy to manage
- ✅ Scalable

**Ready to use!** 🚀
