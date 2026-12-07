export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm text-muted sm:grid-cols-3 sm:px-6">
        <div>
          <p className="font-semibold text-text">Stroll Gaming Association</p>
          <p>A non-profit gaming association.</p>
        </div>
        <div>
          <p className="font-semibold text-text">Opening hours</p>
          <p>Every day 10:00–22:00</p>
        </div>
        <div>
          <p className="font-semibold text-text">Contact</p>
          <p>Ask a board member on Discord or at the club.</p>
        </div>
      </div>
    </footer>
  );
}
