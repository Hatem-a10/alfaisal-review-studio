import type { Metadata } from 'next';
export const metadata: Metadata = {title:'Alfaisal Atlas',applicationName:'Alfaisal Atlas',appleWebApp:{title:'Atlas'},openGraph:{title:'Alfaisal Atlas'},description:'Adaptive reviews, practice MCQs and a personal daily study plan.'};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>{children}</body></html>}
