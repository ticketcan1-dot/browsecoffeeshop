import Enter from '@/components/staff/Enter';

// Opened from a waiter's QR code: it signs them in, nothing to type.
export default function AccessPage() {
    return <Enter space="staff" next="/serveur" back="/serveur" />;
}
