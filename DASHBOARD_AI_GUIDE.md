# Quibleapp Dashboard AI Guide

This document serves as the source of truth for the AI developing the **Quible Admin Dashboard**.

## 1. Project Context
**Quibleapp** is a multi-sided hyperlocal logistics and food delivery platform (like Uber/Grab).
- **Core App:** Built in Expo (React Native).
- **Backend:** Supabase (PostgreSQL).
- **Dashboard:** Next.js (You are here).

## 2. Core Objective
The Admin Dashboard is the control center for platform operations. It must allow admins to:
1.  **Approve/Reject New Signups:** Riders and Restaurants register as `pending`. Admins must verify them to make them `active`.
2.  **Monitor Deliveries:** View active orders and rider locations.
3.  **Manage Financials:** View platform earnings (10% commission) and approve withdrawals.

## 3. Data Models & Status Enums

### Restaurants (`public.restaurants`)
- **Status Column:** `status` (enum: `'pending'`, `'active'`, `'rejected'`, `'suspended'`)
- **Key Fields:** `owner_id`, `name`, `address`, `phone_number`, `business_license_url`
- **Action Required:** Fetch all with `status = 'pending'`. Show "Approve" (update to `'active'`) and "Reject" buttons.

### Riders (`public.riders`)
- **Status Column:** `status` (text: `'pending'`, `'active'`, `'rejected'`, `'suspended'`)
- **Key Fields:** `user_id`, `rider_photo`, `vehicle_type`, `documents` (JSONB)
- **Action Required:** Fetch all with `status = 'pending'`. Show "Approve" (update to `'active'`) and "Reject" buttons.

## 4. Implementation Priorities

### Phase 1: Access Control (Immediate Priority)
- Create a **"Pending Approvals"** widget on the dashboard home.
- Build the **Restaurant Approval Page** (`/resturant`).
- Build the **Rider Approval Page** (`/logistics`).
- **Feature:** Display uploaded documents (licenses/IDs) so the admin can verify them before approving.

### Phase 2: Operations
- **Live Map:** Integrate a map view to show active riders.
- **Order Management:** List active orders and allow manual intervention (re-assign driver, cancel order).

## 5. Technical Notes
- **Supabase Client:** Use the existing Supabase client in `@/utils/supabase` (or create one if missing).
- **Row Level Security (RLS):** The dashboard currently uses a service role or admin login. Ensure you handle auth correctly.
- **Styling:** Use Tailwind CSS (configured in `globals.css`).

## 6. Support Management (Phase 3)
The app has a dynamic Support Page controlled by `public.support_config`.

### Support Settings Page (`/support/settings`)
- **Data Source:** Fetch from `public.support_config` (single row).
- **Features:**
    - Toggle Switches for: `whatsapp_enabled`, `email_enabled`, `call_center_enabled`, `live_chat_enabled`.
    - Input Fields for: `whatsapp_number`, `email_address`, `call_center_number`.
    - **Save Button:** Updates the row in Supabase.

### Support Inbox (`/support/inbox`)
- **Objective:** Admin chat interface to reply to users.
- **Data Source:** `public.messages` table.
- **Logic:**
    - List all `chats` where `rider_id` is NULL (or explicitly flagged as support).
    - On click, show message history.
    - specialized "Reply" input that inserts into `messages` with `sender_id = [admin_id]`.

## 7. Feedback Management
Users can report bugs or suggest improvements via the app.

### Feedback Page (`/feedback`)
- **Data Source:** `public.feedback` table.
- **Features:**
    - List all feedback items (filter by `status=open`).
    - **Enrich Data:** Fetch `public.profiles` using `feedback.user_id` to display the user's Name, Email, and Avatar.
    - **Actions:**
        - "Mark as Closed" button (update `status` to `closed`).
        - "View Details" to see the full message.
