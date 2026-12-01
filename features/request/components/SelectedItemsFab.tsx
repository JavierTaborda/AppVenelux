import BottomModal from "@/components/ui/BottomModal";
import CustomFlatList from "@/components/ui/CustomFlatList";
import CustomImagen from "@/components/ui/CustomImagen";
import NewManualItemModal from "@/features/request/components/NewManualItemModal";
import ProductDetail from "@/features/request/components/ProductDetail";
import { useRequest } from "@/features/request/hooks/useRequest";
import { useSelectedItemsStore } from "@/features/request/stores/useSelectedItemsStore";
import type { VeneluxMaterial } from "@/features/request/types/request";
import { useThemeStore } from "@/stores/useThemeStore";
import { appTheme } from "@/utils/appTheme";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  ToastAndroid,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function SelectedItemsFab() {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const isDark = useThemeStore((s) => s.isDark);
  const router = useRouter();
  const { materials } = useRequest({ autoFetchRequests: false });
  const selected = useSelectedItemsStore((s) => s.selected);
  const setSelected = useSelectedItemsStore((s) => s.setSelected);
  const customItems = useSelectedItemsStore((s) => s.customItems);
  const upsertCustomItem = useSelectedItemsStore((s) => s.upsertCustomItem);
  const incByItem = useSelectedItemsStore((s) => s.incByItem);
  const decByItem = useSelectedItemsStore((s) => s.decByItem);
  const removeByItem = useSelectedItemsStore((s) => s.removeByItem);
  const clear = useSelectedItemsStore((s) => s.clear);

  const [visible, setVisible] = useState(false);
  const [detailItem, setDetailItem] = useState<VeneluxMaterial | null>(null);
  const [newItemVisible, setNewItemVisible] = useState(false);

  const items = useMemo(() => materials || [], [materials]);

  const keyOf = (it: VeneluxMaterial) =>
    it.codigomaterial === "NUEVO"
      ? String(it.noparte || it.nroparte || it.material)
      : String(it.codigomaterial || it.codart || it.noparte);

  const getQuantityByItem = useSelectedItemsStore((s) => s.getQuantityByItem);

  const mergedItems = useMemo(() => {
    const base = items;
    const extras = Object.values(customItems).filter(
      (extra) => !base.some((it) => keyOf(it) === keyOf(extra)),
    );
    return [...base, ...extras];
  }, [customItems, items]);

  // Items filtrados que realmente están en la bolsa
  const selectedEntries = useMemo(
    () => mergedItems.filter((it) => (selected[keyOf(it)] || 0) > 0),
    [mergedItems, selected],
  );

  const totalQty = Object.values(selected).reduce((a, b) => a + b, 0);
  const distinctCount = Object.keys(selected).length;

  useEffect(() => {
    if (totalQty === 0 && visible) {
      setVisible(false);
      setDetailItem(null);
    }
  }, [totalQty, visible]);

  const handleCloseFloatingPanel = () => {
    setVisible(false);
    setDetailItem(null);
  };

  const handleCloseDetail = () => {
    setDetailItem(null);
  };

  const handleClear = () => {
    if (totalQty === 0) return;
    Alert.alert(
      "Vaciar bolsa",
      `¿Quieres quitar ${totalQty} ${totalQty === 1 ? "unidad" : "unidades"} de ${distinctCount} ${distinctCount === 1 ? "producto" : "productos"}?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Vaciar",
          style: "destructive",
          onPress: () => {
            clear();
            setVisible(false);
            if (Platform.OS === "android") {
              ToastAndroid.showWithGravity(
                "Bolsa vaciada",
                ToastAndroid.SHORT,
                ToastAndroid.BOTTOM,
              );
            }
          },
        },
      ],
    );
  };

  const handleRemoveItem = (item: VeneluxMaterial) => {
    const quantity = getQuantityByItem(item);
    Alert.alert(
      "Quitar artículo",
      `Se quitarán ${quantity} ${quantity === 1 ? "unidad" : "unidades"} de "${item.material}" de la bolsa.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Quitar",
          style: "destructive",
          onPress: () => {
            removeByItem(item);
            if (Platform.OS === "android") {
              ToastAndroid.show("Artículo quitado", ToastAndroid.SHORT);
            }
          },
        },
      ],
    );
  };

  const handleOpenSummary = () => {
    if (totalQty === 0) return;
    handleCloseFloatingPanel();
    router.push("/(main)/(tabs)/(request)/confirm");
  };

  const handleCloseNewItem = () => {
    setNewItemVisible(false);
  };

  const handleCreateManualItem = ({
    item,
    quantity,
  }: {
    item: VeneluxMaterial;
    quantity: number;
  }) => {
    upsertCustomItem(item);
    const k = keyOf(item);
    setSelected({ ...selected, [k]: quantity });
    setVisible(true);
    handleCloseNewItem();
  };

  const topOffset = Math.max(insets.top + 12, 16);
  const bottomOffset = Math.max(insets.bottom + 65, 12);
  const maxPanelHeight = Math.min(windowHeight - topOffset - bottomOffset, 900);
  const hasItems = totalQty > 0;

  return (
    <>
      {/* FAB - Botón Flotante de la Bolsa */}
      {hasItems && (
        <Animated.View
          entering={FadeInDown.duration(220)}
          exiting={FadeOutDown.duration(180)}
          style={[
            styles.fabButton,
            {
              right: 16,
              bottom: 192,
              backgroundColor: appTheme.primary.DEFAULT,
            },
          ]}
        >
          <Pressable
            style={styles.fabPressable}
            onPress={() => setVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={`Ver bolsa, ${distinctCount} artículos`}
            android_ripple={{
              color: "rgba(255,255,255,0.08)",
              borderless: false,
            }}
          >
            <Ionicons name="bag" size={22} color="white" />
            <View className="absolute -top-2 -right-2 bg-red-600 rounded-full w-6 h-6 items-center justify-center">
              <Text className="text-white text-xs">{distinctCount}</Text>
            </View>
          </Pressable>
        </Animated.View>
      )}

      <Animated.View
        entering={FadeInDown.duration(220)}
        exiting={FadeOutDown.duration(180)}
        style={[
          styles.fabButton,
          {
            right: hasItems ? 86 : 16,
            bottom: 192,
            backgroundColor: isDark
              ? appTheme.dark.secondary.DEFAULT
              : appTheme.secondary.DEFAULT,
          },
        ]}
      >
        <Pressable
          style={styles.fabPressable}
          onPress={() => setNewItemVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Agregar material nuevo"
          android_ripple={{
            color: "rgba(255,255,255,0.08)",
            borderless: false,
          }}
        >
          <Ionicons name="add" size={24} color="white" />
        </Pressable>
      </Animated.View>

      {visible && (
        <View
          style={[StyleSheet.absoluteFill, { zIndex: 50, elevation: 50 }]}
          pointerEvents="box-none"
        >
          <BlurView intensity={38} tint="dark" style={StyleSheet.absoluteFill}>
            <Pressable style={{ flex: 1 }} onPress={handleCloseFloatingPanel} />
          </BlurView>

          <Animated.View
            entering={FadeInDown.duration(220)}
            exiting={FadeOutDown.duration(180)}
            className="rounded-3xl overflow-hidden border border-neutral-200/70 dark:border-neutral-800/80 bg-componentbg dark:bg-dark-componentbg"
            style={{
              position: "absolute",
              left: 10,
              right: 0,
              top: topOffset,
              bottom: bottomOffset,
              maxHeight: maxPanelHeight,
              zIndex: 99,
              elevation: 51,
              backgroundColor: isDark
                ? appTheme.dark.componentbg
                : appTheme.componentbg,
            }}
          >
            <View className="flex-1">
              <View className="flex-row justify-between items-center pb-2 border-b border-zinc-100 dark:border-zinc-800 px-3 pt-3">
                <View className="flex-col  ">
                  <Text className="text-2xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-50">
                    Resumen
                  </Text>
                  <Text className="text-sm font-semibold text-neutral-600 dark:text-neutral-400">
                    {distinctCount}{" "}
                    {distinctCount === 1 ? "producto" : "productos"} · {totalQty}{" "}
                    {totalQty === 1 ? "unidad" : "unidades"}
                  </Text>
                </View>

                <View className="flex-row items-center gap-3">
                  <Pressable
                    onPress={() => setNewItemVisible(true)}
                    className="h-10 px-3 flex-row items-center justify-center rounded-full bg-secondary/15 dark:bg-dark-secondary/20"
                    accessibilityRole="button"
                    accessibilityLabel="Agregar material nuevo"
                  >
                    <Ionicons name="add" size={20} color="#14B8A6" />
                    <Text className="ml-1 text-xs font-semibold text-secondary dark:text-dark-secondary">
                      Nuevo
                    </Text>
                  </Pressable>

                  {totalQty > 0 && (
                    <Pressable
                      onPress={handleClear}
                      className="w-10 h-10 items-center justify-center rounded-full active:bg-zinc-100 bg-red-300/20 dark:bg-red-600/20"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={22}
                        color="#EF4444"
                      />
                    </Pressable>
                  )}

                  <Pressable
                    onPress={handleCloseFloatingPanel}
                    className="w-10 h-10 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800"
                  >
                    <Ionicons name="close" size={20} color="#6B7280" />
                  </Pressable>
                </View>
              </View>

              {selectedEntries.length === 0 ? (
                <View className="flex-1 items-center justify-center py-20 px-6">
                  <View className="items-center rounded-3xl border border-dashed border-neutral-200 bg-neutral-50 px-5 py-6 dark:border-neutral-800 dark:bg-neutral-900/40">
                    <Ionicons name="bag" size={48} color="#9CA3AF" />
                    <Text className="text-neutral-400 font-medium mt-3 text-base text-center">
                      Tu bolsa está vacía
                    </Text>
                    <Text className="mt-1 text-center text-sm text-neutral-500 dark:text-neutral-400">
                      Puedes agregar un material nuevo desde el botón +
                    </Text>
                    <Pressable
                      onPress={() => setNewItemVisible(true)}
                      className="mt-4 rounded-full bg-secondary dark:bg-dark-secondary px-4 py-2.5"
                    >
                      <Text className="text-sm font-semibold text-white">
                        Agregar material nuevo
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <CustomFlatList
                  data={selectedEntries}
                  keyExtractor={(it) => keyOf(it)}
                  refreshing={false}
                  canRefresh={false}
                  handleRefresh={() => {}}
                  contentContainerStyle={{ paddingBottom: 100 }}
                  renderItem={({ item }) => {
                    const itemQty = getQuantityByItem(item);
                    return (
                      <View className="mb-3 flex-row items-center rounded-2xl border border-neutral-200/80 bg-componentbg px-3 py-3 dark:border-neutral-800 dark:bg-dark-componentbg">
                        <Pressable
                          onPress={() => setDetailItem(item)}
                          accessibilityRole="button"
                          accessibilityLabel={`Ver detalle de ${item.material}`}
                          accessibilityHint="Abre el detalle del producto"
                          android_ripple={{
                            color: "rgba(0,0,0,0.06)",
                            borderless: false,
                          }}
                          className="flex-1 flex-row items-center pr-2"
                        >
                          <View className="h-20 w-20 overflow-hidden rounded-xl border border-neutral-200/50 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800">
                            <CustomImagen img={item.imagen1 ?? ""} />
                          </View>
                          <View className="ml-3 flex-1">
                            <Text
                              className="text-[11px] font-semibold uppercase tracking-wide text-secondary dark:text-dark-secondary"
                              numberOfLines={1}
                            >
                              {item.codigomaterial}
                            </Text>
                            <Text
                              className="mt-0.5 text-sm font-semibold text-neutral-900 dark:text-neutral-100"
                              numberOfLines={2}
                            >
                              {item.material}
                            </Text>
                            <Text
                              className="mt-1 text-xs text-neutral-600 dark:text-neutral-400"
                              numberOfLines={1}
                            >
                              {[item.marca, item.noparte || item.nroparte]
                                .filter(Boolean)
                                .join(" · ")}
                            </Text>
                          </View>
                        </Pressable>

                        <View className="items-center">
                          <Text className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                            {item.unidad}
                          </Text>
                          <View className="flex-row items-center rounded-full border border-neutral-200/60 bg-neutral-100 p-1 dark:border-neutral-700 dark:bg-neutral-800">
                            <Pressable
                              className="h-7 w-7 items-center justify-center rounded-full active:bg-neutral-200 dark:active:bg-neutral-700"
                              onPress={() => decByItem(item)}
                              accessibilityRole="button"
                              accessibilityLabel={`Restar una unidad de ${item.material}`}
                              accessibilityHint="Reduce la cantidad en uno"
                            >
                              <Ionicons
                                name="remove"
                                size={18}
                                color={isDark ? "#F3F4F6" : "#1F2937"}
                              />
                            </Pressable>

                            <Text
                              className="w-6 text-center text-sm font-bold text-neutral-800 dark:text-neutral-100"
                              accessibilityLabel={`${itemQty} unidades`}
                            >
                              {itemQty}
                            </Text>

                            <Pressable
                              className="h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm active:bg-neutral-100 dark:bg-neutral-700"
                              onPress={() => incByItem(item)}
                              accessibilityRole="button"
                              accessibilityLabel={`Agregar una unidad de ${item.material}`}
                              accessibilityHint="Aumenta la cantidad en uno"
                            >
                              <Ionicons
                                name="add"
                                size={18}
                                color={isDark ? "#F3F4F6" : "#1F2937"}
                              />
                            </Pressable>
                          </View>
                          <Pressable
                            className="mt-2 h-8 flex-row items-center justify-center gap-1 rounded-full bg-red-50 px-2.5 active:bg-red-100 dark:bg-red-950/50 dark:active:bg-red-900/60"
                            onPress={() => handleRemoveItem(item)}
                            accessibilityRole="button"
                            accessibilityLabel={`Eliminar todas las unidades de ${item.material}`}
                            accessibilityHint="Solicita confirmación antes de quitar el artículo"
                          >
                            <Ionicons
                              name="trash-outline"
                              size={15}
                              color={isDark ? "#F87171" : "#DC2626"}
                            />
                            <Text className="text-xs font-semibold text-red-700 dark:text-red-300">
                              Quitar
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  }}
                />
              )}
            </View>

            <View className="absolute bottom-0 left-0 right-0 bg-white/95 dark:bg-black/95 px-5 pb-6 pt-3 border-t border-neutral-100 dark:border-neutral-900">
              <Pressable
                disabled={totalQty === 0}
                onPress={handleOpenSummary}
                className={`w-full h-14 rounded-full flex-row items-center justify-center space-x-2 ${
                  totalQty === 0
                    ? "bg-neutral-200 dark:bg-neutral-800"
                    : "bg-primary dark:bg-white active:opacity-90"
                }`}
              >
                <Text
                  className={`text-lg font-bold ${totalQty === 0 ? "text-neutral-400" : "text-white dark:text-black"}`}
                >
                  Confirmar solicitud de materiales
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      )}

      <BottomModal
        visible={Boolean(detailItem)}
        onClose={handleCloseDetail}
        heightPercentage={0.8}
      >
        {detailItem ? (
          <ProductDetail item={detailItem} onClose={handleCloseDetail} />
        ) : null}
      </BottomModal>

      <NewManualItemModal
        visible={newItemVisible}
        onClose={handleCloseNewItem}
        onSubmit={handleCreateManualItem}
      />
    </>
  );
}

const styles = StyleSheet.create({
  fabButton: {
    position: "absolute",
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 50,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 50,
  },
  fabPressable: {
    width: "100%",
    height: "100%",
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
});
