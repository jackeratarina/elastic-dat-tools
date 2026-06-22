import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-white mb-4">Elasticsearch Explorer</h1>
        <p className="text-slate-300 mb-8 max-w-md mx-auto">
          A lightweight web app to connect to Elasticsearch clusters, discover indices, and run searches.
        </p>
        <Link
          href="/connect"
          className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-8 rounded-lg transition-colors"
        >
          Get Started
        </Link>
      </div>
    </main>
  );
}
