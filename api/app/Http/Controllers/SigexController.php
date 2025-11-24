<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Response;
use Illuminate\Support\Facades\Log;

class SigexController extends Controller
{
    private $baseUrl;
    private $apiKey;

    public function __construct()
    {
        $this->baseUrl = env('SIGEX_API_URL', 'https://ls.kazminerals/api');
        $this->apiKey = env('SIGEX_API_KEY');
    }

    /**
     * Универсальный метод для запросов к внешнему API
     */
    private function makeRequest($method, $endpoint, $data = [])
    {
        $headers = [
            'Accept' => 'application/json',
        ];

        // Добавляем токен, если он задан
        if ($this->apiKey) {
            $headers['Authorization'] = 'Bearer ' . $this->apiKey;
        }

        $url = $this->baseUrl . $endpoint;

        try {
            if ($method === 'GET') {
                return Http::withHeaders($headers)->get($url, $data);
            } elseif ($method === 'POST') {
                return Http::withHeaders($headers)->post($url, $data);
            }
        } catch (\Exception $e) {
            Log::error("Sigex API Connection Error: " . $e->getMessage());
            return null;
        }
        
        return null;
    }

    /**
     * 1. GET /api/package
     * Список пакетов
     */
    public function getPackages(Request $request)
    {
        $params = $request->only(['from', 'until', 'organization']);
        
        // Пример вызова внешнего API для списка
        $response = $this->makeRequest('GET', '/packages', $params);

        if ($response && $response->successful()) {
            return response()->json($response->json());
        }

        // Если внешнего API нет, можно вернуть фиктивные данные для теста (опционально)
        return response()->json(['error' => 'Failed to fetch packages from external system'], 500);
    }

    /**
     * 2. GET /api/package/{packageId}
     * Детали пакета
     */
    public function getPackageDetails($packageId)
    {
        $response = $this->makeRequest('GET', "/packages/{$packageId}");

        if ($response && $response->successful()) {
            return response()->json($response->json());
        }

        return response()->json(['error' => 'Package not found'], 404);
    }

    /**
     * 3. GET /api/{id}?lastSignId=X
     * Данные о документе (кто подписал)
     */
    public function getDocumentDetails($id, Request $request)
    {
        $lastSignId = $request->query('lastSignId');
        $endpoint = "/documents/{$id}";
        
        if ($lastSignId) {
            $endpoint .= "?lastSignId={$lastSignId}";
        }

        $response = $this->makeRequest('GET', $endpoint);

        if ($response && $response->successful()) {
            return response()->json($response->json());
        }

        return response()->json(['error' => 'Document info not found'], 404);
    }

    /**
     * 4. GET /api/{id}/data
     * Скачивание бинарных данных (PDF)
     */
    public function getDocumentData($id)
    {
        $url = $this->baseUrl . "/documents/{$id}/data";
        
        $headers = [];
        if ($this->apiKey) {
            $headers['Authorization'] = 'Bearer ' . $this->apiKey;
        }

        try {
            // Используем HTTP клиент Laravel, но возвращаем поток данных
            $response = Http::withHeaders($headers)->get($url);

            if ($response->successful()) {
                $contentType = $response->header('Content-Type') ?: 'application/pdf';
                
                return Response::make($response->body(), 200, [
                    'Content-Type' => $contentType,
                    'Content-Disposition' => 'inline', // Или 'attachment' для скачивания
                ]);
            }
        } catch (\Exception $e) {
            Log::error("Download Error: " . $e->getMessage());
        }

        return response()->json(['error' => 'Could not retrieve document data'], 404);
    }

    /**
     * 5. POST /api/package/{packageId}
     * Прием подписей и отправка их в Sigex
     */
    public function signPackage($packageId, Request $request)
    {
        $request->validate([
            'signatures' => 'required|array',
            'signatures.*.documentId' => 'required|string',
            'signatures.*.signature' => 'required|string',
        ]);

        $signatures = $request->input('signatures');
        $results = [];
        $hasErrors = false;

        foreach ($signatures as $item) {
            $docId = $item['documentId'];
            $signature = $item['signature'];

            // Отправляем подпись конкретного документа
            // POST /api/documents/{id}/signatures
            $response = $this->makeRequest('POST', "/documents/{$docId}/signatures", [
                'signature' => $signature // CMS формат
            ]);

            if ($response && $response->successful()) {
                $results[] = [
                    'documentId' => $docId,
                    'status' => 'success'
                ];
            } else {
                $hasErrors = true;
                $results[] = [
                    'documentId' => $docId,
                    'status' => 'error',
                    'error_details' => $response ? $response->body() : 'Unknown error'
                ];
            }
        }

        if ($hasErrors) {
            return response()->json([
                'message' => 'Some documents failed to sign',
                'results' => $results
            ], 400);
        }

        return response()->json([
            'message' => 'All documents signed successfully',
            'results' => $results
        ]);
    }
}