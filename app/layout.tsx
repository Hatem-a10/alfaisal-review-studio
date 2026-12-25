import type { Metadata } from 'next';
export const metadata: Metadata = {title:'Alfaisal.Review',applicationName:'Alfaisal.Review',appleWebApp:{title:'Alfaisal.Review'},openGraph:{title:'Alfaisal.Review'},description:'Adaptive reviews, practice MCQs and a personal daily study plan.'};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>{children}</body></html>}
