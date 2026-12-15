package com.markethub.cart;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {
    Optional<CartItem> findByCartIdAndProductId(Long cartId, Long productId);
    List<CartItem> findByCartIdOrderByCreatedAtAsc(Long cartId);
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from CartItem item where item.cart.id = :cartId")
    int deleteByCartId(@Param("cartId") Long cartId);
}
