import { GifMaker } from "@/components/GifMaker";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ToastProvider } from "@/lib/toast-context";

export default function Home() {
  return (
    <ToastProvider>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Header />
        <GifMaker />
        <Footer />
      </main>
    </ToastProvider>
  );
}
