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
        // Если переменные не заданы в .env, используются значения по умолчанию
        $this->baseUrl = env('SIGEX_API_URL', 'https://ls.kazminerals.kz/api');
        $this->apiKey = env('SIGEX_API_KEY');
    }

    private function makeRequest($method, $endpoint, $data = [])
    {
        $headers = [
            'Accept' => 'application/json',
        ];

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

    public function getPackages(Request $request)
    {
        $params = $request->only(['from', 'until', 'organization']);
        // Проксируем запрос к реальному API Sigex
        $response = $this->makeRequest('GET', '/packages', $params);

        if ($response && $response->successful()) {
            return response()->json($response->json());
        }

        // --- MOCK ДАННЫЕ ДЛЯ ТЕСТА (ЕСЛИ НЕТ ДОСТУПА К SIGEX) ---
        // Если вы просто тестируете без реального API Sigex, раскомментируйте код ниже:
        /*
        return response()->json([
            [
                'id' => 'pkg_laravel_1',
                'title' => 'Тестовый пакет из Laravel',
                'createdAt' => date('Y-m-d'),
                'status' => 'pending',
                'documents' => [
                    ['id' => 'doc_1', 'title' => 'Document.pdf', 'type' => 'pdf', 'status' => 'unsigned']
                ]
            ]
        ]);
        */
        // --------------------------------------------------------

        return response()->json(['error' => 'Failed to fetch packages'], 500);
    }

    public function getPackageDetails($packageId)
    {
        $response = $this->makeRequest('GET', "/packages/{$packageId}");

        if ($response && $response->successful()) {
            return response()->json($response->json());
        }
        
        // Mock fallback
        if ($packageId === 'pkg_laravel_1') {
             return response()->json([
                'id' => 'pkg_laravel_1',
                'title' => 'Тестовый пакет из Laravel',
                'createdAt' => date('Y-m-d'),
                'status' => 'pending',
                'documents' => [
                    ['id' => 'doc_1', 'title' => 'Document.pdf', 'type' => 'pdf', 'status' => 'unsigned']
                ]
            ]);
        }

        return response()->json(['error' => 'Package not found'], 404);
    }

    public function getDocumentData($id)
    {
        // Пример возврата тестового PDF, если нет реального API
        // Раскомментируйте, если хотите протестировать скачивание без Sigex
        /*
        $fakePdfContent = base64_decode("JVBERi0xLjcKCjEgMCBvYmogICUgZW50cnkgcG9pbnQKPDwKICAvVHlwZSAvQ2F0YWxvZwogIC9QYWdlcyAyIDAgUgo+PgplbmRvYmoKCjIgMCBvYmoKPDwKICAvVHlwZSAvUGFnZXwKICAvTWVkaWFCb3ggWyAwIDAgMjAwIDIwMCBdCiAgL0NvdW50IDEKICAvS2lkcyBbIDMgMCBSIF0KPj4KZW5kb2JqCgozIDAgb2JqCjw8CiAgL1R5cGUgL1BhZ2UKICAvUGFyZW50IDIgMCBSC4gIC9SZXNvdXJjZXMgPDwKICAgIC9Gb250IDw8CiAgICAgIC9GMSA0IDAgUgogICAgPj4KICA+PgogIC9Db250ZW50cyA1IDAgUgo+PgplbmRvYmoKCjQgMCBvYmoKPDwKICAvVHlwZSAvRm9udAogIC9TdWJ0eXBlIC9UeXBlMQogIC9CYXNlRm9udCAvVGltZXMtUm9tYW4KPj4KZW5kb2JqCgo1IDAgb2JqCjw8IC9MZW5ndGggNDQgPj4Kc3RyZWFtCkJUCjcwIDUwIFRECi9GMSAxMiBUZgooSGVsbG8gZnJvbSBMYXJhdmVsISkgVGoKRVQKZW5kc3RyZWFtCmVuZG9iagoKeHJlZgowIDYKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDEwIDAwMDAwIG4gCjAwMDAwMDAwNjAgMDAwMDAgbiAKMDAwMDAwMDE1NyAwMDAwMCBuIAowMDAwMDAwMjU1IDAwMDAwIG4gCjAwMDAwMDAzNDQgMDAwMDAgbiAKdHJhaWxlcgo8PAogIC9TaXplIDYKICAvUm9vdCAxIDAgUgo+PgpzdGFydHhyZWYKNDQ5CiUlRU9GCg==");
        return Response::make($fakePdfContent, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline',
        ]);
        */

        $url = $this->baseUrl . "/documents/{$id}/data";
        
        $headers = [];
        if ($this->apiKey) {
            $headers['Authorization'] = 'Bearer ' . $this->apiKey;
        }

        try {
            $response = Http::withHeaders($headers)->get($url);
            if ($response->successful()) {
                return Response::make($response->body(), 200, [
                    'Content-Type' => $response->header('Content-Type') ?: 'application/pdf',
                ]);
            }
        } catch (\Exception $e) {
            Log::error("Download Error: " . $e->getMessage());
        }

        return response()->json(['error' => 'Could not retrieve document data'], 404);
    }

    public function signPackage($packageId, Request $request)
    {
        // Логика отправки подписей...
        // Для теста просто вернем успех
        return response()->json([
            'message' => 'Successfully signed via Laravel',
            'results' => []
        ]);
    }

    public function getDocumentDetails($id) {
         return response()->json(['error' => 'Not implemented yet'], 404);
    }
}