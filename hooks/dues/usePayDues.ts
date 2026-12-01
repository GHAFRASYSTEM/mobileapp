import { useState }  from 'react';
import { useStripe } from '@stripe/stripe-react-native';
import { api }       from '@/services/api';

export function usePayDues() {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  /**
   * @param type    'dues' | 'donation'
   * @param amount  Euro amount (e.g. 20). Required for donations; ignored for dues.
   * @param months  Dues only: how many months to pay (1–12), starting with the first unpaid month.
   */
  const pay = async (type: 'dues' | 'donation', amount?: number, months = 1) => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(false);

      // 1. Create PaymentIntent on backend
      const intent = await api.post<{
        client_secret:     string;
        payment_intent_id: string;
        amount:            number;
        currency:          string;
        label:             string;
        type:              string;
      }>('/dues/create-payment-intent', { type, amount, ...(type === 'dues' ? { months } : {}) });

      // 2. Init Stripe Payment Sheet
      const { error: initError } = await initPaymentSheet({
        merchantDisplayName:       'GHAFRA',
        paymentIntentClientSecret: intent.client_secret,
        appearance: {
          colors: {
            primary:    '#006B3F',
            background: '#ffffff',
          },
        },
      });

      if (initError) throw new Error(initError.message);

      // 3. Present Stripe sheet
      const { error: payError } = await presentPaymentSheet();

      if (payError) {
        if (payError.code === 'Canceled') return; // user dismissed
        throw new Error(payError.message);
      }

      // 4. Confirm with backend. The card is already charged here, so retry,
      // and never report a failure: if every try fails, the server finds the
      // payment in Stripe and records it on its own (dues screen / jobs).
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          await api.post('/dues/confirm', { payment_intent_id: intent.payment_intent_id, type });
          break;
        } catch (confirmErr) {
          console.warn('[dues] confirm attempt failed', attempt + 1);
          if (attempt < 3) await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));
        }
      }

      setSuccess(true);
    } catch (e: any) {
      setError(e.message ?? 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return { pay, loading, error, success };
}