import { errorMiddleware } from '../middleware/exception.middleware';
import { jwtMiddleware } from '../middleware/jwt.middleware';
import { withStatusCode } from '../responseBuilder';
import categoryRoutes from './category.routes';
import cityRoutes from './city.routes';
import customerRoutes from './customer.routes';
import districtRoutes from './district.routes';
import itemRoutes from './item.routes';
import loginRoutes from './login.routes';
import paymentChannelRoutes from './paymentChannel.routes';
import salesRoutes from './sales.routes';
import subDistrictRoutes from './subDistrict.routes';
import userRoutes from './user.routes';

const routes = (app: import('express').Express) => {
  app.use(jwtMiddleware);
  app.use('/login', loginRoutes);
  app.use('/user', userRoutes);
  app.use('/items', itemRoutes);
  app.use('/category', categoryRoutes);
  app.use('/city', cityRoutes);
  app.use('/district', districtRoutes);
  app.use('/sub-district', subDistrictRoutes);
  app.use('/customer', customerRoutes);
  app.use('/payment-channel', paymentChannelRoutes);
  app.use('/sales', salesRoutes);

  app.use((_request: any, response: any) => {
    response.status(404).json(withStatusCode(404, 'NOT_FOUND', {}));
  });

  app.use(errorMiddleware);
};

export default routes;