package com.markethub.order;
import com.markethub.product.*; import org.springframework.stereotype.Service; import org.springframework.transaction.annotation.Transactional; import java.util.*;
@Service
public class OrderCancellationService {
 private final OrderQueryService query; private final OrderRepository orders; private final OrderItemRepository items; private final ProductRepository products;
 public OrderCancellationService(OrderQueryService q,OrderRepository o,OrderItemRepository i,ProductRepository p){query=q;orders=o;items=i;products=p;}
 @Transactional public OrderSummaryResponse cancel(String email,Long id){
  Order o=query.ownedForUpdate(email,id); if(o.getStatus()!=OrderStatus.PENDING&&o.getStatus()!=OrderStatus.CONFIRMED)throw new CheckoutConflictException("Order cannot be cancelled in status "+o.getStatus());
  List<OrderItem> snapshots=items.findByOrderIdOrderByIdAsc(id);
  Map<Long,Product> locked=products.findAllByIdForUpdate(snapshots.stream().map(OrderItem::getProductId).distinct().sorted().toList()).stream().collect(java.util.stream.Collectors.toMap(Product::getId,java.util.function.Function.identity()));
  for(OrderItem i:snapshots){i.setStatus(OrderStatus.CANCELLED);Product p=locked.get(i.getProductId());if(p!=null){p.setStockQuantity(p.getStockQuantity()+i.getQuantity());if(p.getStatus()==ProductStatus.OUT_OF_STOCK&&p.getStockQuantity()>0)p.setStatus(ProductStatus.ACTIVE);}}
  products.saveAll(locked.values());
  items.saveAll(snapshots);o.setStatus(OrderStatus.CANCELLED);return OrderSummaryResponse.from(orders.saveAndFlush(o));
 }
}
