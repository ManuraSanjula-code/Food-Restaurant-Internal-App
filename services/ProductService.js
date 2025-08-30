const Product = require('../models/Product');

class ProductService {
    async getAllProducts(filters = {}, pagination = {}) {
        try {
            const page = parseInt(pagination.page) || 1;
            const limit = parseInt(pagination.limit) || 10;
            const skip = (page - 1) * limit;

            // Build query
            let query = Product.find(filters);

            // Apply pagination
            query = query.skip(skip).limit(limit);

            // Populate related data
            query = query.populate('availableCurries.curry')
                .populate('availableAddOns.addOn');

            // Execute query
            const products = await query.exec();

            // Get total count for pagination
            const total = await Product.countDocuments(filters);
            const totalPages = Math.ceil(total / limit);

            return {
                products,
                pagination: {
                    page,
                    length: limit,
                    total,
                    totalPages,
                    hasNext: page < totalPages,
                    hasPrev: page > 1
                }
            };
        } catch (error) {
            throw new Error(`Error fetching products: ${error.message}`);
        }
    }

    async getProductById(id) {
        try {
            const product = await Product.findById(id)
                .populate('availableCurries.curry')
                .populate('availableAddOns.addOn');

            if (!product) {
                throw new Error('Product not found');
            }
            return product;
        } catch (error) {
            throw new Error(`Error fetching product: ${error.message}`);
        }
    }

    async createProduct(productData) {
        try {
            console.log('Creating product with data:', productData);
            const product = new Product(productData);
            const savedProduct = await product.save();
            console.log('Product saved successfully:', savedProduct._id);
            return await this.getProductById(savedProduct._id);
        } catch (error) {
            console.error('Error creating product:', error);
            throw new Error(`Error creating product: ${error.message}`);
        }
    }

    async updateProduct(id, updateData) {
        try {
            const product = await Product.findByIdAndUpdate(
                id,
                { ...updateData, updatedAt: Date.now() },
                { new: true, runValidators: true }
            ).populate('availableCurries.curry')
                .populate('availableAddOns.addOn');

            if (!product) {
                throw new Error('Product not found');
            }
            return product;
        } catch (error) {
            throw new Error(`Error updating product: ${error.message}`);
        }
    }

    async deleteProduct(id) {
        try {
            const product = await Product.findByIdAndDelete(id);
            if (!product) {
                throw new Error('Product not found');
            }
            return { message: 'Product deleted successfully' };
        } catch (error) {
            throw new Error(`Error deleting product: ${error.message}`);
        }
    }

    async addCurryToProduct(productId, curryId, additionalPrice = 0) {
        try {
            const product = await Product.findById(productId);
            if (!product) {
                throw new Error('Product not found');
            }

            const existingCurry = product.availableCurries.find(
                item => item.curry && item.curry.toString() === curryId
            );

            if (existingCurry) {
                throw new Error('Curry already added to this product');
            }

            product.availableCurries.push({
                curry: curryId,
                additionalPrice
            });

            const updatedProduct = await product.save();
            return await this.getProductById(updatedProduct._id);
        } catch (error) {
            throw new Error(`Error adding curry to product: ${error.message}`);
        }
    }

    async addAddOnToProduct(productId, addOnId, additionalPrice = 0) {
        try {
            const product = await Product.findById(productId);
            if (!product) {
                throw new Error('Product not found');
            }

            const existingAddOn = product.availableAddOns.find(
                item => item.addOn && item.addOn.toString() === addOnId
            );

            if (existingAddOn) {
                throw new Error('Add-on already added to this product');
            }

            product.availableAddOns.push({
                addOn: addOnId,
                additionalPrice
            });

            const updatedProduct = await product.save();
            return await this.getProductById(updatedProduct._id);
        } catch (error) {
            throw new Error(`Error adding add-on to product: ${error.message}`);
        }
    }

    async removeCurryFromProduct(productId, curryId) {
        try {
            const product = await Product.findById(productId);
            if (!product) {
                throw new Error('Product not found');
            }

            product.availableCurries = product.availableCurries.filter(
                item => item.curry.toString() !== curryId
            );

            const updatedProduct = await product.save();
            return await this.getProductById(updatedProduct._id);
        } catch (error) {
            throw new Error(`Error removing curry from product: ${error.message}`);
        }
    }

    async removeAddOnFromProduct(productId, addOnId) {
        try {
            const product = await Product.findById(productId);
            if (!product) {
                throw new Error('Product not found');
            }

            product.availableAddOns = product.availableAddOns.filter(
                item => item.addOn.toString() !== addOnId
            );

            const updatedProduct = await product.save();
            return await this.getProductById(updatedProduct._id);
        } catch (error) {
            throw new Error(`Error removing add-on from product: ${error.message}`);
        }
    }
}

module.exports = new ProductService();