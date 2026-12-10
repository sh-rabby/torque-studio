import { useEffect } from 'react';

export default function ConceptPage({ src, title }) {
  useEffect(() => {
    document.title = `${title} · Concept by Torque Studio`;
  }, [title]);

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <iframe
        src={src}
        title={title}
        className="w-full h-full border-0 block"
      />
    </div>
  );
}
