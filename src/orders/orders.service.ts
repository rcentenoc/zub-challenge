import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderStatus } from './order.entity';
import { OrderItem } from './order-item.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UsersService } from '../users/users.service';
import { ProductsService } from '../products/products.service';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private ordersRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private orderItemsRepository: Repository<OrderItem>,
    private usersService: UsersService,
    private productsService: ProductsService,
  ) { }

  async findAll(): Promise<Order[]> {
    try {
      return this.ordersRepository.find({
        relations: ['user', 'items', 'items.product']
      });
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not retrieve orders');
    }
  }

  async findOne(id: number): Promise<Order> {
    try {
      const order = await this.ordersRepository.findOne({
        where: { id },
        relations: ['user', 'items', 'items.product'],
      });
      if (!order) {
        throw new NotFoundException(`Order #${id} not found`);
      }
      return order;
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not retrieve the order');
    }
  }

  async findByUser(userId: number): Promise<Order[]> {
    try {
      return this.ordersRepository.find({
        where: { userId },
        relations: ['items', 'items.product'],
      });
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not retrieve orders for user');
    }
  }

  async create(createOrderDto: CreateOrderDto): Promise<Order> {
    try {
      const user = await this.usersService.findOne(createOrderDto.userId);

      const order = this.ordersRepository.create({
        userId: user.id,
        status: OrderStatus.PENDING,
      });
      const savedOrder = await this.ordersRepository.save(order);

      let total = 0;
      for (const itemDto of createOrderDto.items) {
        const product = await this.productsService.findOne(itemDto.productId);

        if (product.stock < itemDto.quantity) {
          throw new BadRequestException(`Not enough stock for ${product.name}`);
        }

        const orderItem = this.orderItemsRepository.create({
          orderId: savedOrder.id,
          productId: product.id,
          quantity: itemDto.quantity,
          price: product.price,
        });

        await this.orderItemsRepository.save(orderItem);
        total += product.price * itemDto.quantity;
        await this.productsService.updateStock(product.id, product.stock - itemDto.quantity);
      }

      savedOrder.total = total;
      await this.ordersRepository.save(savedOrder);

      return this.findOne(savedOrder.id);
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not create order');
    }
  }

  async updateStatus(id: number, status: OrderStatus): Promise<Order> {
    try {
      const order = await this.findOne(id);
      order.status = status;
      return this.ordersRepository.save(order);
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not update order status');
    }
  }

  async cancel(id: number): Promise<Order> {
    try {
      const order = await this.findOne(id);

      if (order.status !== OrderStatus.PENDING) {
        throw new BadRequestException('Only pending orders can be cancelled');
      }

      for (const item of order.items) {
        const product = await this.productsService.findOne(item.productId);
        await this.productsService.updateStock(product.id, item.quantity + product.stock);
      }

      order.status = OrderStatus.CANCELLED;
      return this.ordersRepository.save(order);
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not cancel order');
    }
  }
}
