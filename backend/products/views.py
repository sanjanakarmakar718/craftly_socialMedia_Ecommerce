from django.db.models import Q
from django.db.models.deletion import ProtectedError
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Product
from .serializers import ProductSerializer


class ProductPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = 'page_size'
    max_page_size = 50


class ProductListCreateView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    pagination_class = ProductPagination

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get(self, request):
        products = Product.objects.filter(is_available=True)
        if request.user.is_authenticated and request.user.role == 'ARTIST':
            products = Product.objects.filter(
                Q(is_available=True) | Q(artist=request.user)
            )
        products = products.select_related('artist')

        category = request.query_params.get('category', '').strip()
        if category:
            products = products.filter(category__iexact=category)

        search = request.query_params.get('search', '').strip()
        if search:
            products = products.filter(
                Q(name__icontains=search) |
                Q(description__icontains=search) |
                Q(artist__username__icontains=search) |
                Q(artist__full_name__icontains=search)
            )

        paginator = self.pagination_class()
        page = paginator.paginate_queryset(products, request)
        serializer = ProductSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        if request.user.role != 'ARTIST':
            return Response({
                'success': False,
                'message': 'Only Artist accounts can add products.',
            }, status=status.HTTP_403_FORBIDDEN)

        serializer = ProductSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            product = serializer.save(artist=request.user)
            return Response({
                'success': True,
                'message': 'Your product has been added to the marketplace.',
                'product': ProductSerializer(product, context={'request': request}).data,
            }, status=status.HTTP_201_CREATED)

        return Response({
            'success': False,
            'message': 'Please check the product details and try again.',
            'errors': serializer.errors,
        }, status=status.HTTP_400_BAD_REQUEST)


class ProductDetailView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_object(self, request, pk):
        try:
            product = Product.objects.select_related('artist').get(pk=pk)
        except Product.DoesNotExist:
            return None

        is_owner = request.user.is_authenticated and product.artist_id == request.user.id
        if not product.is_available and not is_owner:
            return None
        return product

    def get(self, request, pk):
        product = self.get_object(request, pk)
        if not product:
            return Response({
                'success': False,
                'message': 'Product not found.',
            }, status=status.HTTP_404_NOT_FOUND)

        return Response({
            'success': True,
            'product': ProductSerializer(product, context={'request': request}).data,
        })

    def patch(self, request, pk):
        product = self.get_object(request, pk)
        if not product:
            return Response({
                'success': False,
                'message': 'Product not found.',
            }, status=status.HTTP_404_NOT_FOUND)
        if product.artist_id != request.user.id:
            return Response({
                'success': False,
                'message': 'You can only edit your own products.',
            }, status=status.HTTP_403_FORBIDDEN)

        previous_image_name = product.image.name
        serializer = ProductSerializer(
            product,
            data=request.data,
            partial=True,
            context={'request': request},
        )
        if not serializer.is_valid():
            return Response({
                'success': False,
                'message': 'Please check the product details and try again.',
                'errors': serializer.errors,
            }, status=status.HTTP_400_BAD_REQUEST)

        updated_product = serializer.save()
        if updated_product.image.name != previous_image_name:
            updated_product.image.storage.delete(previous_image_name)

        return Response({
            'success': True,
            'message': 'Your product has been updated.',
            'product': ProductSerializer(updated_product, context={'request': request}).data,
        })

    def delete(self, request, pk):
        product = self.get_object(request, pk)
        if not product:
            return Response({
                'success': False,
                'message': 'Product not found.',
            }, status=status.HTTP_404_NOT_FOUND)
        if product.artist_id != request.user.id:
            return Response({
                'success': False,
                'message': 'You can only delete your own products.',
            }, status=status.HTTP_403_FORBIDDEN)

        image_name = product.image.name if product.image else None
        try:
            product.delete()
        except ProtectedError:
            return Response({
                'success': False,
                'message': 'This product cannot be deleted because it is part of an order.',
            }, status=status.HTTP_409_CONFLICT)
        if image_name:
            product.image.storage.delete(image_name)
        return Response({
            'success': True,
            'message': 'Product deleted.',
        }, status=status.HTTP_200_OK)
