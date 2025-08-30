const Curry = require('../models/Curry');

class CurryService {
    async getAllCurries(filters = {}, pagination = {}) {
        try {
            const page = parseInt(pagination.page) || 1;
            const limit = parseInt(pagination.limit) || 10;
            const skip = (page - 1) * limit;

            // Build query
            let query = Curry.find(filters);

            // Apply pagination
            query = query.skip(skip).limit(limit);

            // Populate related data
            query = query.populate('compatibleProducts');

            // Execute query
            const curries = await query.exec();

            // Get total count for pagination
            const total = await Curry.countDocuments(filters);
            const totalPages = Math.ceil(total / limit);

            return {
                curries,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages,
                    hasNext: page < totalPages,
                    hasPrev: page > 1
                }
            };
        } catch (error) {
            throw new Error(`Error fetching curries: ${error.message}`);
        }
    }

    async getCurryById(id) {
        try {
            const curry = await Curry.findById(id).populate('compatibleProducts');
            if (!curry) {
                throw new Error('Curry not found');
            }
            return curry;
        } catch (error) {
            throw new Error(`Error fetching curry: ${error.message}`);
        }
    }

    async createCurry(curryData) {
        try {
            const curry = new Curry(curryData);
            const savedCurry = await curry.save();
            return await this.getCurryById(savedCurry._id);
        } catch (error) {
            throw new Error(`Error creating curry: ${error.message}`);
        }
    }

    async updateCurry(id, updateData) {
        try {
            const curry = await Curry.findByIdAndUpdate(
                id,
                { ...updateData, updatedAt: Date.now() },
                { new: true, runValidators: true }
            ).populate('compatibleProducts');

            if (!curry) {
                throw new Error('Curry not found');
            }
            return curry;
        } catch (error) {
            throw new Error(`Error updating curry: ${error.message}`);
        }
    }

    async deleteCurry(id) {
        try {
            const curry = await Curry.findByIdAndDelete(id);
            if (!curry) {
                throw new Error('Curry not found');
            }
            return { message: 'Curry deleted successfully' };
        } catch (error) {
            throw new Error(`Error deleting curry: ${error.message}`);
        }
    }
}

module.exports = new CurryService();