import { Button } from '../../components/ui';

export default function NotFound() {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-serif text-8xl text-blush">404</p>
      <h1 className="mt-2 text-4xl">This page has gone for a blow-out</h1>
      <p className="mt-3 text-charcoal-soft">We couldn’t find what you were looking for.</p>
      <Button to="/" className="mt-8">Back to home</Button>
    </div>
  );
}
