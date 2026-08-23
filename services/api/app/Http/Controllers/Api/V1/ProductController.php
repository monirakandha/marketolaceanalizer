<?php
namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $products = $request->user()->products()->with('listings')->paginate(20);
        return response()->json($products);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:500',
            'description' => 'nullable|string',
            'brand' => 'nullable|string|max:255',
            'category' => 'nullable|string|max:255',
            'sku' => 'nullable|string|max:100',
            'upc' => 'nullable|string|max:50',
            'ean' => 'nullable|string|max:50',
            'attributes' => 'nullable|array',
            'images' => 'nullable|array',
        ]);
        $product = $request->user()->products()->create($validated);
        return response()->json($product, 201);
    }

    public function show(Product $product): JsonResponse
    {
        $product->load(['listings', 'canonicalProduct']);
        return response()->json($product);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $product->update($request->all());
        return response()->json($product);
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->delete();
        return response()->json(['message' => 'Product deleted']);
    }
}
