import Hero from '@/components/home/hero/Hero';
import Collections from '@/components/home/Collections';
import HowTo from '@/components/home/HowTo';
import Visit from '@/components/home/Visit';

export default function Home() {
    return (
        <>
            <main>
                <Hero />
                <Collections />
                <HowTo />
            </main>
            <Visit />
        </>
    );
}
