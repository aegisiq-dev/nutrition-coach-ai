import { useEffect } from 'react';

const Index = () => {
  useEffect(() => {
    // Redirect to the static HTML app
    window.location.href = '/app.html';
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <p className="text-muted-foreground">Redirecting to AegisIQ Stock Ledger...</p>
      </div>
    </div>
  );
};

export default Index;
