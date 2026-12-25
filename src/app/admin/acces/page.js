import { redirect } from 'next/navigation';
import { canSignIn } from '@/lib/db';
import Enter from '@/components/staff/Enter';

// Opened from the manager's own QR code.
export default function ManagerAccessPage() {
    if (!canSignIn()) redirect('/admin/login'); // explains what is missing
    return <Enter space="manager" next="/admin/tableau-de-bord" back="/admin/login" />;
}
