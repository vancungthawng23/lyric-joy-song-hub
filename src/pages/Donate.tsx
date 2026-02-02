import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Heart, Coffee, Zap, Crown, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const presetAmounts = [
  { amount: 5, label: '$5', icon: Coffee, description: 'Buy us a coffee' },
  { amount: 10, label: '$10', icon: Heart, description: 'Show your love' },
  { amount: 25, label: '$25', icon: Zap, description: 'Power supporter' },
  { amount: 50, label: '$50', icon: Crown, description: 'Legendary patron' },
];

export default function Donate() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      toast.success('Thank you for your donation! Your support means the world to us.');
      setSearchParams({});
    }
    if (searchParams.get('canceled') === 'true') {
      toast.info('Donation canceled. Feel free to try again anytime.');
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const handleAmountSelect = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount('');
  };

  const handleCustomAmountChange = (value: string) => {
    if (/^\d*\.?\d{0,2}$/.test(value) || value === '') {
      setCustomAmount(value);
      setSelectedAmount(null);
    }
  };

  const getFinalAmount = () => {
    if (customAmount) {
      return parseFloat(customAmount);
    }
    return selectedAmount || 0;
  };

  const handleDonate = async () => {
    const amount = getFinalAmount();
    
    if (!amount || amount < 1) {
      toast.error('Please select or enter a donation amount (minimum $1)');
      return;
    }

    setIsLoading(true);
    
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      
      const response = await supabase.functions.invoke('create-donation-checkout', {
        body: { amount: Math.round(amount * 100) },
      });

      if (response.error) {
        throw new Error(response.error.message || 'Failed to create checkout session');
      }

      if (response.data?.url) {
        window.location.href = response.data.url;
      } else {
        throw new Error('No checkout URL returned');
      }
    } catch (error: any) {
      console.error('Donation error:', error);
      if (error.message?.includes('not configured')) {
        toast.error('Stripe is not configured yet. Please check back later!');
      } else {
        toast.error(error.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center mb-12">
          <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-6">
            <Heart className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
            Support <span className="gradient-text">LyricVerse</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Your donation helps us keep the music flowing. Every contribution goes towards maintaining our servers, adding new features, and expanding our lyrics database.
          </p>
        </div>

        {/* Donation Card */}
        <Card className="max-w-2xl mx-auto border-border/50 bg-card/50 backdrop-blur">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-display">Choose Your Amount</CardTitle>
            <CardDescription>Select a preset amount or enter a custom donation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            {/* Preset Amounts */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {presetAmounts.map(({ amount, label, icon: Icon, description }) => (
                <button
                  key={amount}
                  onClick={() => handleAmountSelect(amount)}
                  className={`p-4 rounded-lg border-2 transition-all duration-200 hover-lift ${
                    selectedAmount === amount
                      ? 'border-primary bg-primary/10'
                      : 'border-border/50 bg-secondary/50 hover:border-primary/50'
                  }`}
                >
                  <Icon className={`w-6 h-6 mx-auto mb-2 ${
                    selectedAmount === amount ? 'text-primary' : 'text-muted-foreground'
                  }`} />
                  <div className="font-display font-bold text-lg">{label}</div>
                  <div className="text-xs text-muted-foreground">{description}</div>
                </button>
              ))}
            </div>

            {/* Custom Amount */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Or enter a custom amount
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg text-muted-foreground">
                  $
                </span>
                <Input
                  type="text"
                  placeholder="Enter amount"
                  value={customAmount}
                  onChange={(e) => handleCustomAmountChange(e.target.value)}
                  className="pl-8 h-12 text-lg bg-secondary/50 border-border/50"
                />
              </div>
            </div>

            {/* Summary */}
            {getFinalAmount() > 0 && (
              <div className="bg-primary/10 rounded-lg p-4 text-center">
                <p className="text-sm text-muted-foreground mb-1">You're donating</p>
                <p className="text-3xl font-display font-bold text-primary">
                  ${getFinalAmount().toFixed(2)}
                </p>
              </div>
            )}

            {/* Donate Button */}
            <Button
              onClick={handleDonate}
              disabled={isLoading || getFinalAmount() < 1}
              className="w-full h-14 text-lg font-semibold glow-effect"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Heart className="mr-2 h-5 w-5" />
                  Donate ${getFinalAmount() > 0 ? getFinalAmount().toFixed(2) : '0.00'}
                </>
              )}
            </Button>

            {/* Security Note */}
            <p className="text-xs text-muted-foreground text-center">
              🔒 All payments are securely processed through Stripe. We never store your payment information.
            </p>
          </CardContent>
        </Card>

        {/* Benefits */}
        <div className="max-w-3xl mx-auto mt-16">
          <h2 className="text-2xl font-display font-bold text-center mb-8">
            Why Donate?
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center p-6 rounded-lg bg-card/50 border border-border/50">
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">Keep Us Running</h3>
              <p className="text-sm text-muted-foreground">
                Help cover server costs and keep the platform fast and reliable
              </p>
            </div>
            <div className="text-center p-6 rounded-lg bg-card/50 border border-border/50">
              <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-4">
                <Heart className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-semibold mb-2">Ad-Free Experience</h3>
              <p className="text-sm text-muted-foreground">
                Your support helps us stay ad-free and focused on what matters
              </p>
            </div>
            <div className="text-center p-6 rounded-lg bg-card/50 border border-border/50">
              <div className="w-12 h-12 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-4">
                <Crown className="w-6 h-6 text-success" />
              </div>
              <h3 className="font-semibold mb-2">Expand Content</h3>
              <p className="text-sm text-muted-foreground">
                Donations help us add more artists and songs to our library
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
