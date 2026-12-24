import { readCode } from '@/lib/code-text';
import Door from '@/components/staff/Door';

// Opened from the manager's QR code. The code is used only when the button is pressed,
// so that link previews in messaging apps cannot consume it.
export default async function AccessPage({ searchParams }) {
    return <Door access={readCode((await searchParams).c)} />;
}
