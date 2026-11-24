// ============================================================================
// SUPABASE EDGE FUNCTIONS
// ============================================================================
// Deploy these functions in your Supabase project
// Go to: Functions → Create New Function
// ============================================================================

// ============================================================================
// FUNCTION 1: create-employee-user
// ============================================================================
// Purpose: Create auth user for new employee
// Endpoint: /functions/v1/create-employee-user
// Method: POST
// Body: { email, password, name, role, department, jobTitle }
// Response: { user_id }

/*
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

    // Validate input
    if (!email || !password || !name) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: email, password, name" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Create auth user with admin API
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name,
        role: role || "employee",
        department: department || "General",
        jobTitle: jobTitle || "New Hire",
      },
    });

    if (error) {
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ 
        user_id: data.user.id,
        email: data.user.email,
        message: "User created successfully"
      }),
      { 
        status: 200,
        headers: { "Content-Type": "application/json" } 
      }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
*/

// ============================================================================
// FUNCTION 2: send-offer-letter
// ============================================================================
// Purpose: Send offer letter via email or WhatsApp
// Endpoint: /functions/v1/send-offer-letter
// Method: POST
// Body: { offerLetterId, channel, recipientEmail, tempPassword }
// Response: { success, message }

/*
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// For email - using Resend (example)
// import { Resend } from "https://esm.sh/resend@2.0.0";
// const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

// For WhatsApp - using Twilio (example)
// import twilio from "https://esm.sh/twilio@3.0.0";
// const twilioClient = twilio(
//   Deno.env.get("TWILIO_ACCOUNT_SID"),
//   Deno.env.get("TWILIO_AUTH_TOKEN")
// );

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { offerLetterId, channel, recipientEmail, tempPassword } = await req.json();

    // Validate input
    if (!offerLetterId || !channel || !recipientEmail || !tempPassword) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Get offer letter details
    const { data: offerLetter, error: fetchError } = await supabase
      .from("offer_letters")
      .select("*")
      .eq("id", offerLetterId)
      .single();

    if (fetchError || !offerLetter) {
      return new Response(
        JSON.stringify({ error: "Offer letter not found" }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      );
    }

    // Send via email
    if (channel === "email") {
      // Example using Resend
      /*
      const { data, error } = await resend.emails.send({
        from: "hr@company.com",
        to: recipientEmail,
        subject: "Welcome to Our Company - Your Offer Letter",
        html: `
          <h2>Welcome!</h2>
          <p>We're excited to have you join our team.</p>
          <p><strong>Your Login Credentials:</strong></p>
          <p>Email: ${recipientEmail}</p>
          <p>Password: ${tempPassword}</p>
          <p>Please change your password after first login.</p>
          <p><strong>Offer Letter:</strong></p>
          <p>${offerLetter.offer_text}</p>
        `,
      });

      if (error) throw error;
      */

      console.log(`Email sent to ${recipientEmail}`);
      console.log(`Credentials: ${recipientEmail} / ${tempPassword}`);
    }

    // Send via WhatsApp
    else if (channel === "whatsapp") {
      // Example using Twilio
      /*
      const message = await twilioClient.messages.create({
        body: `Welcome to our company!\n\nYour login credentials:\nEmail: ${recipientEmail}\nPassword: ${tempPassword}\n\nPlease change your password after first login.`,
        from: "whatsapp:+1234567890",
        to: `whatsapp:${recipientEmail}`,
      });
      */

      console.log(`WhatsApp sent to ${recipientEmail}`);
      console.log(`Credentials: ${recipientEmail} / ${tempPassword}`);
    }

    else {
      return new Response(
        JSON.stringify({ error: "Invalid channel. Use 'email' or 'whatsapp'" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Offer letter sent via ${channel}`,
        offerLetterId
      }),
      { 
        status: 200,
        headers: { "Content-Type": "application/json" } 
      }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
*/

// ============================================================================
// DEPLOYMENT INSTRUCTIONS
// ============================================================================

/*
1. Go to your Supabase project dashboard
2. Navigate to "Functions" in the left sidebar
3. Click "Create a new function"
4. Name it: "create-employee-user"
5. Copy the code from FUNCTION 1 above (uncomment it)
6. Click "Deploy"
7. Repeat for "send-offer-letter" function

Environment Variables needed:
- SUPABASE_URL (automatically available)
- SUPABASE_SERVICE_ROLE_KEY (automatically available)
- RESEND_API_KEY (if using Resend for email)
- TWILIO_ACCOUNT_SID (if using Twilio for WhatsApp)
- TWILIO_AUTH_TOKEN (if using Twilio for WhatsApp)

To add environment variables:
1. Go to Function settings
2. Click "Environment variables"
3. Add your keys
*/

// ============================================================================
// INTEGRATION EXAMPLES
// ============================================================================

// EMAIL INTEGRATION - Resend
/*
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const { data, error } = await resend.emails.send({
  from: "hr@company.com",
  to: recipientEmail,
  subject: "Welcome to Our Company - Your Offer Letter",
  html: `
    <h2>Welcome!</h2>
    <p>We're excited to have you join our team.</p>
    <p><strong>Your Login Credentials:</strong></p>
    <p>Email: ${recipientEmail}</p>
    <p>Password: ${tempPassword}</p>
    <p>Please change your password after first login.</p>
  `,
});
*/

// EMAIL INTEGRATION - SendGrid
/*
import sgMail from "https://esm.sh/@sendgrid/mail@7.7.0";

sgMail.setApiKey(Deno.env.get("SENDGRID_API_KEY"));

const msg = {
  to: recipientEmail,
  from: "hr@company.com",
  subject: "Welcome to Our Company - Your Offer Letter",
  html: `
    <h2>Welcome!</h2>
    <p>We're excited to have you join our team.</p>
    <p><strong>Your Login Credentials:</strong></p>
    <p>Email: ${recipientEmail}</p>
    <p>Password: ${tempPassword}</p>
  `,
};

await sgMail.send(msg);
*/

// WHATSAPP INTEGRATION - Twilio
/*
import twilio from "https://esm.sh/twilio@3.0.0";

const twilioClient = twilio(
  Deno.env.get("TWILIO_ACCOUNT_SID"),
  Deno.env.get("TWILIO_AUTH_TOKEN")
);

const message = await twilioClient.messages.create({
  body: `Welcome to our company!\n\nYour login credentials:\nEmail: ${recipientEmail}\nPassword: ${tempPassword}\n\nPlease change your password after first login.`,
  from: "whatsapp:+1234567890",
  to: `whatsapp:${recipientEmail}`,
});
*/

// ============================================================================
// END OF EDGE FUNCTIONS
// ============================================================================
