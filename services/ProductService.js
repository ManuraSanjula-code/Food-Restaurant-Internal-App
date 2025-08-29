const Product = require('../models/Product');

class ProductService {
    static async getProducts(filter = {}, page = 1, limit = 10) {
        const { category, available, search } = filter;
        let queryFilter = {};

        if (category) queryFilter.category = category;
        if (available !== undefined) queryFilter.available = available === 'true';

        if (search) {
            queryFilter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { ingredients: { $in: [new RegExp(search, 'i')] } }
            ];
        }

        const skip = (page - 1) * limit;

        const products = await Product.find(queryFilter)
            .sort({ category: 1, name: 1 })
            .skip(skip)
            .limit(limit);

        const total = await Product.countDocuments(queryFilter);
        const totalPages = Math.ceil(total / limit);

        return {
            products,
            pagination: {
                current: page,
                total: totalPages,
                count: products.length,
                totalItems: total,
                hasNext: page < totalPages,
                hasPrev: page > 1
            }
        };
    }

    static async createProduct(productData) {
        const product = new Product({ ...productData, updatedAt: new Date() });
        return await product.save();
    }

    static async updateProduct(id, productData) {
        return await Product.findByIdAndUpdate(
            id,
            { ...productData, updatedAt: new Date() },
            { new: true }
        );
    }

    static async deleteProduct(id) {
        return await Product.findByIdAndDelete(id);
    }
}

module.exports = ProductService;