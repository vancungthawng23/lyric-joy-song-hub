

# Plan: Admin Artist Deletion & Processed Request Notifications

## Overview
This plan covers two features:
1. **Admin Artist Deletion**: Allow admins to delete artists from the Manage Songs page
2. **Processed Request Notifications**: Replace approved/rejected requests with a notification system that auto-clears after viewing

---

## Feature 1: Admin Artist Deletion

### Current State
- Artists can be created and edited in `ManageSongs.tsx`
- No delete functionality exists for artists
- RLS policy "Admins can manage artists" already allows DELETE for admin users

### Implementation

#### 1.1 Update ManageSongs.tsx
Add a delete button and confirmation dialog for the selected artist:

- Add `Trash2` icon import (already imported)
- Add state for tracking artist to delete: `const [artistToDelete, setArtistToDelete] = useState<Artist | null>(null)`
- Create delete mutation that:
  1. First deletes all lyrics for songs by this artist
  2. Then deletes all songs by this artist
  3. Finally deletes the artist
- Add AlertDialog for confirmation with warning about song deletion
- Add delete button next to the selected artist's close button

**UI Changes:**
- Add a red trash button in the selected artist card
- Show confirmation dialog warning that all songs will also be deleted
- After deletion, clear selected artist and invalidate queries

---

## Feature 2: Processed Request Notifications

### Current State
- Users see all their requests (pending, approved, rejected) in `MyRequests.tsx`
- Requests stay visible forever, even after processing
- No notification system exists

### Design Decision
Instead of deleting processed requests from the database, we'll:
1. Add a `user_viewed_at` column to track when users viewed their processed request
2. Show a notification icon in the navbar when there are unviewed processed requests
3. On the My Requests page, only show pending requests as cards
4. Show a notification banner for processed requests that auto-deletes after viewing

### Implementation

#### 2.1 Database Migration
Add a new column to `song_requests` table:
```sql
ALTER TABLE public.song_requests
ADD COLUMN user_viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;
```

Also add DELETE policy so users can delete their own processed requests:
```sql
CREATE POLICY "Users can delete their own processed requests"
ON public.song_requests FOR DELETE
TO authenticated
USING (auth.uid() = user_id AND status != 'pending');
```

#### 2.2 Update Navbar.tsx
Add notification indicator for unviewed processed requests:
- Query for count of processed requests where `user_viewed_at IS NULL`
- Show bell icon with badge count next to "My Requests" dropdown item
- Only show for logged-in users

#### 2.3 Redesign MyRequests.tsx
Transform the page to separate pending requests from processed notifications:

**New Layout:**
1. **Notification Section** (at top)
   - Show unviewed processed requests as dismissible notifications
   - Approved: Green success style with "Your request for X was approved!"
   - Rejected: Red info style with admin notes if any
   - When user clicks dismiss or views for a few seconds, mark as viewed and delete

2. **Pending Requests Section**
   - Keep existing card design for pending requests only
   - Header shows count of pending requests

**Behavior:**
- On mount, automatically mark displayed processed requests as viewed after 2 seconds
- Provide a dismiss button that immediately deletes the notification
- After viewing, the notification disappears

---

## Technical Details

### Files to Create
None

### Files to Modify

1. **supabase/migrations/[timestamp]_add_request_notifications.sql**
   - Add `user_viewed_at` column
   - Add DELETE policy for users

2. **src/pages/ManageSongs.tsx**
   - Add artist deletion mutation
   - Add confirmation dialog
   - Add delete button to selected artist UI

3. **src/pages/MyRequests.tsx**
   - Split query into pending vs processed requests
   - Add notification banner component for processed requests
   - Add auto-view marking with useEffect
   - Add dismiss/delete functionality

4. **src/components/layout/Navbar.tsx**
   - Add query for unviewed notification count
   - Add bell icon with badge to user dropdown

### Database Changes Summary
| Change | Table | Details |
|--------|-------|---------|
| Add column | song_requests | `user_viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL` |
| Add RLS policy | song_requests | Users can DELETE their own processed requests |

### Edge Cases Handled
- Artists with songs: cascade delete lyrics, then songs, then artist
- Empty notifications: don't show notification section if none exist
- Page refresh: notifications persist until explicitly dismissed
- Multiple unviewed: show count badge in navbar

