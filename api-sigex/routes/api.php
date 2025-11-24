<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\SigexController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// 1. Получение списка пакетов (с поддержкой фильтров)
// GET /api/package?from=xxx&until=yyy&organization=true
Route::get('/package', [SigexController::class, 'getPackages']);

// 2. Получение данных о конкретном пакете (состав пакета)
// GET /api/package/{packageId}
Route::get('/package/{packageId}', [SigexController::class, 'getPackageDetails']);

// 3. Сохранение подписей пакета
// POST /api/package/{packageId}
Route::post('/package/{packageId}', [SigexController::class, 'signPackage']);

// 4. Получение информации о документе (кто подписал)
// GET /api/{id}?lastSignId=X
Route::get('/{id}', [SigexController::class, 'getDocumentDetails']);

// 5. Скачивание файла (PDF)
// GET /api/{id}/data
Route::get('/{id}/data', [SigexController::class, 'getDocumentData']);