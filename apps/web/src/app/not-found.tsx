export default function NotFound() {
  return (
    <main>
      <h1>Asset not found</h1>
      <section className="panel">
        <p>That asset is not in the status service.</p>
        <p>
          <a className="back-link" href="/">
            Back to assets
          </a>
        </p>
      </section>
    </main>
  );
}
