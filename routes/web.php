<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ThesisWorkflowController;
use Illuminate\Support\Facades\Route;

Route::get('/', [AuthController::class, 'welcome'])->name('welcome');

Route::post('/auth/demo-login', [AuthController::class, 'demoLogin'])->name('auth.demo');
Route::post('/auth/login', [AuthController::class, 'login'])->name('auth.login');
Route::post('/auth/logout', [AuthController::class, 'logout'])->name('auth.logout');
Route::post('/demo/reset', [AuthController::class, 'resetDemo'])->name('demo.reset');

// Public / authenticated live similarity check endpoint for interactive Copilot testing
Route::post('/api/similarity-check', [ThesisWorkflowController::class, 'checkSimilarity'])->name('api.similarity');

Route::middleware('auth')->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // Student workflows
    Route::post('/thesis/propose', [ThesisWorkflowController::class, 'proposeOrUpdateTopic'])->name('thesis.propose');
    Route::post('/thesis/{thesis}/revisions', [ThesisWorkflowController::class, 'submitRevision'])->name('thesis.revisions.store');
    Route::post('/thesis/{thesis}/guidance-logs', [ThesisWorkflowController::class, 'storeGuidanceLog'])->name('thesis.guidance.store');

    // Lecturer & Coordinator review workflows
    Route::post('/revisions/{revision}/review', [ThesisWorkflowController::class, 'reviewRevision'])->name('revisions.review');
    Route::post('/guidance-logs/{guidanceLog}/verify', [ThesisWorkflowController::class, 'verifyGuidanceLog'])->name('guidance.verify');
    Route::post('/defenses/{defenseSchedule}/complete', [ThesisWorkflowController::class, 'finalizeDefense'])->name('defenses.complete');

    // Coordinator back-office & constraint-satisfaction auto-scheduler
    Route::post('/coordinator/thesis/{thesis}/assign-supervisor', [ThesisWorkflowController::class, 'assignSupervisor'])->name('coordinator.assign');
    Route::post('/coordinator/thesis/{thesis}/auto-schedule', [ThesisWorkflowController::class, 'autoScheduleSingle'])->name('coordinator.schedule.single');
    Route::post('/coordinator/auto-schedule-batch', [ThesisWorkflowController::class, 'autoScheduleBatch'])->name('coordinator.schedule.batch');
});

Route::redirect('/login', '/')->name('login');
