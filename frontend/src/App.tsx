import { SoundCloudWidget } from "./components/SoundCloudWidget";

export default function App(): JSX.Element {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f2f2f2] text-[#111111]">
      <div className="fixed inset-x-0 top-0 h-64 bg-[linear-gradient(135deg,#ff7700_0%,#ff5500_48%,#ff3300_100%)]" />
      <div className="fixed inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.045)_1px,transparent_1px),linear-gradient(0deg,rgba(0,0,0,0.035)_1px,transparent_1px)] bg-[size:42px_42px]" />
      <section className="relative flex min-h-screen items-center justify-center px-4 py-8 sm:px-6">
        <SoundCloudWidget />
      </section>
    </main>
  );
}
