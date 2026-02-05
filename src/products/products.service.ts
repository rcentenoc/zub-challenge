import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './product.entity';
import { CreateProductDto } from './dto/create-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
  ) { }

  async findAll(): Promise<Product[]> {
    try {
      return this.productsRepository.find();
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not retrieve products');
    }
  }

  async findOne(id: number): Promise<Product> {
    try {
      const product = await this.productsRepository.findOne({ where: { id } });
      if (!product) {
        throw new NotFoundException(`Product #${id} not found`);
      }
      return product;
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not retrieve the product');
    }
  }

  async findAvailable(): Promise<Product[]> {
    try {
      return this.productsRepository.find({
        where: { isAvailable: true }
      });
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not retrieve available products');
    }
  }

  async create(createProductDto: CreateProductDto): Promise<Product> {
    try {
      const product = this.productsRepository.create(createProductDto);
      return this.productsRepository.save(product);
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not create product');
    }
  }

  async updateStock(id: number, quantity: number): Promise<Product> {
    try {
      const product = await this.findOne(id);
      product.stock = quantity;
      return this.productsRepository.save(product);
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not update product stock');
    }
  }

  async remove(id: number): Promise<Product> {
    try {
      const product = await this.findOne(id);
      await this.productsRepository.remove(product);
      return { ...product, id };
    } catch (error) {
      throw new BadRequestException(error.message || 'Could not delete product');
    }
  }
}
