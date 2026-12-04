from decimal import Decimal

from rest_framework import serializers

from products.models import Product
from products.serializers import ProductSerializer

from .models import (
    ORDER_ITEM_STATUS_TRANSITIONS,
    Cart,
    CartItem,
    Order,
    OrderItem,
)


class CartItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    unit_price = serializers.DecimalField(
        source='product.price',
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ('id', 'product', 'unit_price', 'quantity', 'subtotal')

    def get_subtotal(self, obj):
        return obj.subtotal


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ('id', 'items', 'total')

    def get_total(self, obj):
        return sum((item.subtotal for item in obj.items.all()), start=Decimal('0.00'))


class CartItemInputSerializer(serializers.Serializer):
    product_id = serializers.PrimaryKeyRelatedField(
        source='product',
        queryset=Product.objects.all(),
    )
    quantity = serializers.IntegerField(min_value=1, default=1)


class CartItemQuantitySerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1)


class CheckoutSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    contact_number = serializers.RegexField(
        regex=r'^[0-9]{10}$',
        max_length=20,
        trim_whitespace=False,
        error_messages={
            'required': 'Please enter your 10-digit mobile number.',
            'blank': 'Please enter your 10-digit mobile number.',
            'invalid': 'Enter a valid 10-digit Indian mobile number (digits 0-9 only).',
        },
    )
    delivery_address = serializers.CharField(max_length=1000)
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100)
    pin_code = serializers.RegexField(
        regex=r'^[0-9]{6}$',
        max_length=10,
        error_messages={'invalid': 'Enter a valid six-digit PIN code.'},
    )


class OrderItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = (
            'id',
            'product',
            'quantity',
            'price_at_purchase',
            'subtotal',
            'status',
            'status_display',
        )

    status_display = serializers.CharField(source='get_status_display', read_only=True)

    def get_subtotal(self, obj):
        return obj.subtotal


class ArtistOrderItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    available_statuses = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = (
            'id',
            'product',
            'quantity',
            'price_at_purchase',
            'status',
            'status_display',
            'available_statuses',
        )

    def get_available_statuses(self, obj):
        return ORDER_ITEM_STATUS_TRANSITIONS[obj.status]


class ArtistOrderSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='full_name', read_only=True)
    items = ArtistOrderItemSerializer(
        source='artist_items',
        many=True,
        read_only=True,
    )

    class Meta:
        model = Order
        fields = ('id', 'created_at', 'customer_name', 'items')


class ArtistOrderDetailSerializer(ArtistOrderSerializer):
    class Meta(ArtistOrderSerializer.Meta):
        fields = ArtistOrderSerializer.Meta.fields + (
            'contact_number',
            'delivery_address',
            'city',
            'state',
            'pin_code',
        )


class ArtistOrderItemStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.STATUS_CHOICES)


class OrderSerializer(serializers.ModelSerializer):
    customer = serializers.PrimaryKeyRelatedField(read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Order
        fields = (
            'id',
            'customer',
            'full_name',
            'contact_number',
            'delivery_address',
            'city',
            'state',
            'pin_code',
            'total_amount',
            'status',
            'status_display',
            'payment_method',
            'payment_status',
            'created_at',
            'items',
        )
        read_only_fields = fields
