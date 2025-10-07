import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import resourcesToBackend from 'i18next-resources-to-backend';

// Language resources
const resources = {
  en: {
    common: {
      // Navigation
      home: 'Home',
      explore: 'Explore',
      collections: 'Collections',
      create: 'Create',
      profile: 'Profile',
      
      // General
      price: 'Price',
      volume: '24h Volume',
      floor: 'Floor Price',
      listed: 'Listed',
      forSale: 'For Sale',
      auction: 'Auction',
      notForSale: 'Not for Sale',
      likes: 'Likes',
      views: 'Views',
      rarity: 'Rarity',
      rank: 'Rank',
      score: 'Score',
      lastSale: 'Last Sale',
      
      // Actions
      buy: 'Buy Now',
      bid: 'Place Bid',
      list: 'List for Sale',
      edit: 'Edit',
      save: 'Save',
      cancel: 'Cancel',
      connect: 'Connect Wallet',
      disconnect: 'Disconnect',
      like: 'Like',
      unlike: 'Unlike',
      
      // Status
      verified: 'Verified',
      loading: 'Loading...',
      error: 'Error',
      success: 'Success',
      
      // Theme
      lightMode: 'Light Mode',
      darkMode: 'Dark Mode',
      systemMode: 'System',
      
      // Collection
      totalItems: 'Total Items',
      owners: 'Owners',
      createdBy: 'Created by',
      
      // Profile
      ownedNFTs: 'Owned NFTs',
      listings: 'Active Listings',
      activity: 'Activity',
      transactions: 'Transactions',
      editProfile: 'Edit Profile',
      uploadAvatar: 'Upload Avatar',
      bio: 'Bio',
      
      // Accessibility
      closeDialog: 'Close dialog',
      openMenu: 'Open menu',
      previousPage: 'Previous page',
      nextPage: 'Next page',
      sortBy: 'Sort by',
      filterBy: 'Filter by',
    }
  },
  es: {
    common: {
      // Navigation
      home: 'Inicio',
      explore: 'Explorar',
      collections: 'Colecciones',
      create: 'Crear',
      profile: 'Perfil',
      
      // General
      price: 'Precio',
      volume: 'Volumen 24h',
      floor: 'Precio Mínimo',
      listed: 'En Venta',
      forSale: 'En Venta',
      auction: 'Subasta',
      notForSale: 'No en Venta',
      likes: 'Me Gusta',
      views: 'Vistas',
      rarity: 'Rareza',
      rank: 'Rango',
      score: 'Puntuación',
      lastSale: 'Última Venta',
      
      // Actions
      buy: 'Comprar Ahora',
      bid: 'Hacer Oferta',
      list: 'Poner en Venta',
      edit: 'Editar',
      save: 'Guardar',
      cancel: 'Cancelar',
      connect: 'Conectar Billetera',
      disconnect: 'Desconectar',
      like: 'Me Gusta',
      unlike: 'No Me Gusta',
      
      // Status
      verified: 'Verificado',
      loading: 'Cargando...',
      error: 'Error',
      success: 'Éxito',
      
      // Theme
      lightMode: 'Modo Claro',
      darkMode: 'Modo Oscuro',
      systemMode: 'Sistema',
      
      // Collection
      totalItems: 'Elementos Totales',
      owners: 'Propietarios',
      createdBy: 'Creado por',
      
      // Profile
      ownedNFTs: 'NFTs Propios',
      listings: 'Listados Activos',
      activity: 'Actividad',
      transactions: 'Transacciones',
      editProfile: 'Editar Perfil',
      uploadAvatar: 'Subir Avatar',
      bio: 'Biografía',
      
      // Accessibility
      closeDialog: 'Cerrar diálogo',
      openMenu: 'Abrir menú',
      previousPage: 'Página anterior',
      nextPage: 'Página siguiente',
      sortBy: 'Ordenar por',
      filterBy: 'Filtrar por',
    }
  },
  zh: {
    common: {
      // Navigation
      home: '首页',
      explore: '探索',
      collections: '收藏品',
      create: '创建',
      profile: '个人资料',
      
      // General
      price: '价格',
      volume: '24小时交易量',
      floor: '底价',
      listed: '已上架',
      forSale: '待售',
      auction: '拍卖',
      notForSale: '非售品',
      likes: '点赞',
      views: '浏览',
      rarity: '稀有度',
      rank: '排名',
      score: '分数',
      lastSale: '最近售价',
      
      // Actions
      buy: '立即购买',
      bid: '出价',
      list: '上架销售',
      edit: '编辑',
      save: '保存',
      cancel: '取消',
      connect: '连接钱包',
      disconnect: '断开连接',
      like: '点赞',
      unlike: '取消点赞',
      
      // Status
      verified: '已验证',
      loading: '加载中...',
      error: '错误',
      success: '成功',
      
      // Theme
      lightMode: '浅色模式',
      darkMode: '深色模式',
      systemMode: '系统',
      
      // Collection
      totalItems: '总数量',
      owners: '拥有者',
      createdBy: '创建者',
      
      // Profile
      ownedNFTs: '拥有的NFT',
      listings: '活跃上架',
      activity: '活动',
      transactions: '交易记录',
      editProfile: '编辑个人资料',
      uploadAvatar: '上传头像',
      bio: '个人简介',
      
      // Accessibility
      closeDialog: '关闭对话框',
      openMenu: '打开菜单',
      previousPage: '上一页',
      nextPage: '下一页',
      sortBy: '排序方式',
      filterBy: '筛选条件',
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .use(resourcesToBackend((language: string, namespace: string) => {
    // Return the resource for the language and namespace
    return Promise.resolve(resources[language as keyof typeof resources]?.[namespace as keyof typeof resources.en] || {});
  }))
  .init({
    fallbackLng: 'en',
    debug: false,
    
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
    },
    
    interpolation: {
      escapeValue: false, // not needed for react as it escapes by default
    },
    
    resources,
    
    // Add namespace
    defaultNS: 'common',
    ns: ['common'],
  });

export default i18n;
