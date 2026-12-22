
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const allowedRoles = ["admin", "supervisor", "staff", "viewer"];

export async function POST(request: NextRequest) {
  try {
    // Verify the requesting user's login session.
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Unauthorised request." },
        { status: 401 }
      );
    }

    const token = authorization.substring(7);

    const supabaseAuth = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { data: authData, error: authError } =
      await supabaseAuth.auth.getUser(token);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Invalid login session." },
        { status: 401 }
      );
    }

    const authUserId = authData.user.id;
    console.log("API authenticated user ID:", authUserId);

    // Confirm that the requester is an active Admin.
   const { data: adminProfile, error: profileCheckError } =
  await supabaseAdmin
    .from("staff_profiles")
    .select("id, auth_user_id, is_active")
    .eq("auth_user_id", authUserId)
    .eq("is_active", true)
    .maybeSingle();

   const { data: adminRole, error: roleCheckError } =
  await supabaseAdmin
    .from("user_roles")
    .select("auth_user_id, role")
    .eq("auth_user_id", authUserId)
    .eq("role", "admin")
    .maybeSingle();

   if (profileCheckError || roleCheckError) {
  console.error("Admin permission check:", {
    profileCheckError,
    roleCheckError,
  });
}

if (!adminProfile || !adminRole) {
  return NextResponse.json(
    {
      error: `Admin check failed. Profile found: ${!!adminProfile}. Role found: ${!!adminRole}.`,
      profileFound: !!adminProfile,
      roleFound: !!adminRole,
    },
    { status: 403 }
  );
}

    // Read and validate the new staff details.
    const body = await request.json();

    const staff_number = String(body.staff_number || "").trim();
    const full_name = String(body.full_name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const designation = String(body.designation || "").trim();
    const department_id = String(body.department_id || "").trim();
    const role = String(body.role || "").trim().toLowerCase();

    if (
      !staff_number ||
      !full_name ||
      !email ||
      !department_id ||
      !allowedRoles.includes(role)
    ) {
      return NextResponse.json(
        { error: "Please provide all required staff details." },
        { status: 400 }
      );
    }

    // Confirm that the selected department is active.
    const { data: department } = await supabaseAdmin
      .from("departments")
      .select("id")
      .eq("id", department_id)
      .eq("is_active", true)
      .maybeSingle();

    if (!department) {
      return NextResponse.json(
        { error: "The selected department is invalid or inactive." },
        { status: 400 }
      );
    }

    // Prevent duplicate staff numbers and email addresses.
    const { data: existingNumber } = await supabaseAdmin
      .from("staff_profiles")
      .select("id")
      .eq("staff_number", staff_number)
      .maybeSingle();

    const { data: existingEmail } = await supabaseAdmin
      .from("staff_profiles")
      .select("id")
      .ilike("email", email)
      .maybeSingle();

    if (existingNumber || existingEmail) {
      return NextResponse.json(
        { error: "This staff number or email address is already registered." },
        { status: 409 }
      );
    }

    // Send the invitation email.
    const redirectTo = new URL(
      "/auth/accept-invitation",
      request.url
    ).toString();

    const { data: invitation, error: invitationError } =
      await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
        redirectTo,
        data: { full_name },
      });

    if (invitationError || !invitation.user) {
      return NextResponse.json(
        { error: invitationError?.message || "Invitation could not be sent." },
        { status: 400 }
      );
    }

    const newAuthUserId = invitation.user.id;

    // Create the staff profile.
    const { error: profileError } = await supabaseAdmin
      .from("staff_profiles")
      .insert({
        auth_user_id: newAuthUserId,
        staff_number,
        full_name,
        email,
        designation: designation || null,
        department_id,
        is_active: true,
      });

    if (profileError) {
      await supabaseAdmin.auth.admin.deleteUser(newAuthUserId);

      return NextResponse.json(
        { error: profileError.message },
        { status: 400 }
      );
    }

    // Assign the selected role.
    const { error: roleError } = await supabaseAdmin
      .from("user_roles")
      .insert({
        auth_user_id: newAuthUserId,
        role,
      });

    if (roleError) {
      await supabaseAdmin
        .from("staff_profiles")
        .delete()
        .eq("auth_user_id", newAuthUserId);

      await supabaseAdmin.auth.admin.deleteUser(newAuthUserId);

      return NextResponse.json(
        { error: roleError.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: "Staff registered and invitation email sent successfully.",
    });
  } catch (error) {
    console.error("Staff registration error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while registering staff." },
      { status: 500 }
    );
  }
}
