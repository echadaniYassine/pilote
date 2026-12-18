<?php

namespace App\Http\Controllers;

use App\Actions\Payments\RecordInPersonPaymentAction;
use App\Actions\Payments\RenderPaymentReceiptAction;
use App\Actions\Payments\StoreOnlinePaymentAction;
use App\Actions\Payments\VerifyPaymentAction;
use App\Http\Requests\Payments\RecordPaymentRequest;
use App\Http\Requests\Payments\StorePaymentRequest;
use App\Http\Requests\Payments\VerifyPaymentRequest;
use App\Http\Resources\PaymentResource;
use App\Models\Payment;
use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class PaymentController extends Controller
{
    private const WITH = ['student.user', 'verifier'];

    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Payment::class);

        $status = $request->query('status');

        $payments = Payment::query()
            ->with(self::WITH)
            ->visibleTo($request->user())
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($request->query('student_id'), fn ($q, $id) => $q->where('student_id', $id))
            // the verification queue is worked oldest first
            ->orderBy('created_at', $status === 'pending' ? 'asc' : 'desc')
            ->orderBy('id', $status === 'pending' ? 'asc' : 'desc')
            ->paginate($this->perPage($request))
            ->withQueryString();

        return PaymentResource::collection($payments);
    }

    public function store(StorePaymentRequest $request, StoreOnlinePaymentAction $action): JsonResponse
    {
        $payment = $action->execute(
            $request->user()->studentProfile,
            $request->user(),
            $request->integer('amount_cents'),
            $request->string('method')->toString(),
            $request->file('file'),
        );

        return (new PaymentResource($payment->load(self::WITH)))->response()->setStatusCode(201);
    }

    public function storeInPerson(RecordPaymentRequest $request, RecordInPersonPaymentAction $action): JsonResponse
    {
        $payment = $action->execute(
            Student::findOrFail($request->integer('student_id')),
            $request->user(),
            $request->integer('amount_cents'),
            $request->string('method')->toString(),
        );

        return (new PaymentResource($payment->load(self::WITH)))->response()->setStatusCode(201);
    }

    public function verify(VerifyPaymentRequest $request, Payment $payment, VerifyPaymentAction $action): PaymentResource
    {
        $payment = $action->execute($payment, $request->user(), $request->string('status')->toString(), $request->input('reason'));

        return new PaymentResource($payment->load(self::WITH));
    }

    public function receipt(Payment $payment): Response
    {
        Gate::authorize('view', $payment);
        abort_unless($payment->hasReceipt() && Storage::disk('local')->exists($payment->receipt_path), 404, __('messages.payments.no_receipt'));

        return Storage::disk('local')->download($payment->receipt_path, $payment->receipt_original_name, [
            'Content-Type' => $payment->receipt_mime,
        ]);
    }

    public function printable(Payment $payment, RenderPaymentReceiptAction $action): Response
    {
        Gate::authorize('view', $payment);

        return $action->execute($payment);
    }
}
