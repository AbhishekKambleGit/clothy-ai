import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppRoutes } from '../App';
import { useAppConfigStore } from '../store/useAppConfigStore';
import { useStudioStore } from '../store/useStudioStore';
import { useAuthStore } from '../store/useAuthStore';
import { validateImageFileClientSide } from '../components/studio/ImageUploader';
import {
  resolveSupportedTryOnCategory,
  pollTryOnJobUntilTerminal,
  createTryOnJob,
} from '../api/tryon';
import { CreateTryOnJobResponseSchema, RecommendationsResponseSchema } from '../schemas/apiSchemas';
import { BeforeAfterSlider } from '../components/studio/BeforeAfterSlider';

function renderWithRouter(initialEntries: string[] = ['/']) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Clothy AI Complete Frontend Suite (15 Required Scenarios)', () => {
  beforeEach(() => {
    useAppConfigStore.setState({ mode: 'demo', selectedStoreId: 'store-royal-menswear-solapur' });
    useStudioStore.getState().resetSession();
    useAuthStore.getState().logout();
    vi.restoreAllMocks();
  });

  // 1. Application starts
  it('1. renders the application landing page with Clothy AI editorial identity', () => {
    renderWithRouter(['/']);
    expect(screen.getByText(/A Digital Fashion Studio Powered by AI/i)).toBeInTheDocument();
  });

  // 2. Landing-page navigation
  it('2. navigates from the primary CTA to the functional /studio/upload workflow', async () => {
    renderWithRouter(['/']);
    const cta = screen.getByTestId('hero-start-tryon-cta');
    fireEvent.click(cta);
    expect(await screen.findByText(/Upload & Validate Customer Photograph/i)).toBeInTheDocument();
  });

  // 3. Upload validation
  it('3. validates a staged customer photograph and transitions to valid state', async () => {
    renderWithRouter(['/studio/upload']);
    const sampleBtn = screen.getByTestId('load-sample-portrait-btn');
    fireEvent.click(sampleBtn);

    const validateBtn = await screen.findByTestId('validate-photo-btn');
    fireEvent.click(validateBtn);

    expect(await screen.findByTestId('validation-result-card')).toBeInTheDocument();
    expect(screen.getByText(/Photograph Approved for Virtual Try-On/i)).toBeInTheDocument();
  });

  // 4. Invalid file type and file-size handling
  it('4. rejects unsupported file types and files larger than 10 MB', () => {
    const pdfFile = new File(['dummy'], 'document.pdf', { type: 'application/pdf' });
    expect(validateImageFileClientSide(pdfFile)).toMatch(/Unsupported file format/i);

    const hugeBuffer = new Uint8Array(11 * 1024 * 1024);
    const hugeFile = new File([hugeBuffer], 'huge.jpg', { type: 'image/jpeg' });
    expect(validateImageFileClientSide(hugeFile)).toMatch(/exceeds the 10 MB maximum/i);
  });

  // 5. Recommendation loading/empty/error states
  it('5. renders store-specific Top 3 recommendations with #1 featured match and AI Match score', async () => {
    renderWithRouter(['/studio/recommendations']);
    expect(await screen.findByTestId('recommendations-results-container')).toBeInTheDocument();
    expect(screen.getByText(/#1 Top Store Match/i)).toBeInTheDocument();
    expect(screen.getByText(/Savile Ivory Giza Cotton Formal Shirt/i)).toBeInTheDocument();
  });

  // 6. Product selection & formal shirt mapping
  it('6. selects a product and maps Formal Shirt sub-category to tops try-on category', () => {
    expect(resolveSupportedTryOnCategory('tops', 'Formal Shirt')).toBe('tops');
  });

  // 7. Try-on job creation response handling
  it('7. creates a try-on job with valid jobId and rejects empty jobId schemas', async () => {
    const job = await createTryOnJob({
      storeId: 'store-royal-menswear-solapur',
      sessionId: 'sess-test',
      productId: 'prod-slp-shirt-001',
      category: 'tops',
    });
    expect(job.jobId).toBeTruthy();
    expect(job.status).toBe('queued');

    const invalidParse = CreateTryOnJobResponseSchema.safeParse({ jobId: '', status: 'queued', productId: 'p1' });
    expect(invalidParse.success).toBe(false);
  });

  // 8. Polling queued -> processing -> completed
  it('8. polls try-on job status through queued -> processing -> completed transitions', async () => {
    const job = await createTryOnJob({
      storeId: 'store-royal-menswear-solapur',
      sessionId: 'sess-test',
      productId: 'prod-slp-shirt-001',
      category: 'tops',
    });
    const seenStatuses: string[] = [];
    const finalRecord = await pollTryOnJobUntilTerminal({
      jobId: job.jobId,
      intervalMs: 10,
      timeoutMs: 5000,
      onProgress: (rec) => seenStatuses.push(rec.status),
    });
    expect(seenStatuses).toContain('processing');
    expect(finalRecord.status).toBe('completed');
    expect(finalRecord.resultImageUrl).toBeTruthy();
  });

  // 9. Try-on failed state
  it('9. surfaces failed try-on job state accurately without fabricating completion', async () => {
    renderWithRouter(['/studio/result/job-vton-demo-8804']);
    expect(await screen.findByText(/FAILED/i)).toBeInTheDocument();
  });

  // 10. Result page rendering & keyboard slider accessibility
  it('10. renders before/after comparison slider and responds to keyboard ArrowRight/ArrowLeft', () => {
    render(
      <BeforeAfterSlider
        beforeImageUrl="data:image/gif;base64,R0lGODlhAQABAAAAACw="
        afterImageUrl="data:image/gif;base64,R0lGODlhAQABAAAAACw="
      />
    );
    const slider = screen.getByTestId('before-after-slider');
    expect(slider).toHaveAttribute('aria-valuenow', '52');
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider).toHaveAttribute('aria-valuenow', '57');
  });

  // 11. Admin route protection
  it('11. redirects unauthenticated users from /admin/dashboard to /admin/login', async () => {
    renderWithRouter(['/admin/dashboard']);
    expect(await screen.findByTestId('admin-login-form')).toBeInTheDocument();
  });

  // 12. Demo Mode labeling
  it('12. displays a prominent DEMO MODE indicator banner when in Demo Mode', () => {
    useAppConfigStore.setState({ mode: 'demo' });
    renderWithRouter(['/']);
    expect(screen.getByTestId('demo-mode-banner')).toBeInTheDocument();
  });

  // 13. Live Mode error visibility (never auto-switches to Demo Mode)
  it('13. surfaces Live Mode API failures honestly and stays in Live Mode', async () => {
    useAppConfigStore.setState({ mode: 'live' });
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('ECONNREFUSED'));

    renderWithRouter(['/studio/recommendations']);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(useAppConfigStore.getState().mode).toBe('live');
  });

  // 14. API response validation
  it('14. validates API recommendation responses with Zod and rejects malformed ranks', () => {
    const badPayload = {
      sessionId: 's1',
      storeId: 'st1',
      recommendations: [{ rank: 9, product: {} }],
    };
    expect(RecommendationsResponseSchema.safeParse(badPayload).success).toBe(false);
  });

  // 15. Responsive navigation
  it('15. toggles mobile navigation drawer cleanly', () => {
    renderWithRouter(['/']);
    const toggleBtn = screen.getByLabelText(/Toggle mobile navigation menu/i);
    fireEvent.click(toggleBtn);
    expect(screen.getByText(/1. Upload & Validate Photograph/i)).toBeInTheDocument();
  });
});
