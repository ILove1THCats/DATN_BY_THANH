// src/screens/HomeScreen.tsx
import React, { useRef, useState } from 'react';
import { 
  View, 
  Button, 
  TouchableOpacity, 
  Image, 
  StyleSheet, 
  Text, 
  Alert,
  TextInput,
  ScrollView
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import WebView from 'react-native-webview';
import { HomeScreenNavigationProp } from '../types/navigation';
import { AuthService } from '../services/authService';

const HomeScreen = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const webViewRef = useRef<WebView>(null);
  const [searchText, setSearchText] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<any>(null);
  const [isMapReady, setIsMapReady] = useState(false);

  const handleLogout = async () => {
    const result = await AuthService.signOut();
    if (result.success) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    }
  };

  const currentUser = AuthService.getCurrentUser();

  // Xử lý message từ WebView
  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      switch (data.type) {
        case 'MAP_READY':
          setIsMapReady(true);
          console.log('Bản đồ đã sẵn sàng');
          break;
          
        case 'MARKER_CLICK':
          setSelectedLocation(data.data);
          Alert.alert(
            data.data.name,
            `${data.data.description}\n\n⭐ Đánh giá: ${data.data.rating}/5`,
            [
              { text: 'OK', style: 'default' },
              { 
                text: 'Xem chi tiết', 
                onPress: () => navigation.navigate('Profile', { name: data.data.name })
              }
            ]
          );
          break;
          
        default:
          console.log('Unknown message type:', data.type);
      }
    } catch (error) {
      console.error('Lỗi xử lý message từ WebView:', error);
    }
  };

  // Tìm kiếm địa điểm
  const handleSearch = () => {
    if (webViewRef.current && searchText.trim()) {
      webViewRef.current.injectJavaScript(`
        window.onLocationSearch("${searchText.trim()}");
        true;
      `);
    }
  };

  // Reset bản đồ về vị trí mặc định
  const handleResetMap = () => {
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(`
        map.setView([10.762622, 106.660172], 13);
        true;
      `);
    }
    setSearchText('');
    setSelectedLocation(null);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        {currentUser && (
          <Text style={styles.welcomeText}>
            👋 Xin chào, {currentUser.email}!
          </Text>
        )}
        
        <View style={styles.buttonRow}>
          <Button
            title="Hồ sơ"
            onPress={() => navigation.navigate('Profile', { name: 'Jane' })}
          />
          
          <Button
            title="Đăng xuất"
            onPress={handleLogout}
            color="#FF3B30"
          />
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm kiếm địa điểm..."
          value={searchText}
          onChangeText={setSearchText}
          onSubmitEditing={handleSearch}
        />
        <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
          <Text style={styles.searchButtonText}>🔍</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.resetButton} onPress={handleResetMap}>
          <Text style={styles.resetButtonText}>🔄</Text>
        </TouchableOpacity>
      </View>

      {/* Map Container */}
      <View style={styles.mapContainer}>
      <WebView
        ref={webViewRef}
        source={{ 
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
              <style>
                body { margin: 0; padding: 0; }
                #map { width: 100%; height: 100vh; }
              </style>
            </head>
            <body>
              <div id="map"></div>
              <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
              <script>
                // Khởi tạo bản đồ
                const map = L.map('map').setView([10.762622, 106.660172], 13);
                
                // Thêm tile layer
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                  attribution: '© OpenStreetMap contributors'
                }).addTo(map);
                
                // Thêm marker
                L.marker([10.762622, 106.660172])
                  .addTo(map)
                  .bindPopup('Hello from React Native!')
                  .openPopup();
                
                // Thông báo khi map ready
                if (window.ReactNativeWebView) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'MAP_READY',
                    message: 'Bản đồ đã sẵn sàng'
                  }));
                }
              </script>
            </body>
            </html>
          `
        }}
        style={styles.map}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        onMessage={handleWebViewMessage}
        onError={(error) => console.error('WebView error:', error)}
        onLoadEnd={() => console.log('WebView load completed')}
      />
        {!isMapReady && (
          <View style={styles.loadingOverlay}>
            <Text style={styles.loadingText}>Đang tải bản đồ...</Text>
          </View>
        )}
      </View>

      {/* Selected Location Info */}
      {selectedLocation && (
        <View style={styles.locationInfo}>
          <Text style={styles.locationName}>{selectedLocation.name}</Text>
          <Text style={styles.locationDescription}>{selectedLocation.description}</Text>
          <Text style={styles.locationRating}>⭐ {selectedLocation.rating}/5</Text>
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <Text style={styles.sectionTitle}>Khám phá nhanh</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={() => {
              if (webViewRef.current) {
                webViewRef.current.injectJavaScript(`
                  map.setView([10.7720, 106.6983], 15);
                  true;
                `);
              }
            }}
          >
            <Text style={styles.quickActionText}>🏪 Chợ</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={() => {
              if (webViewRef.current) {
                webViewRef.current.injectJavaScript(`
                  map.setView([10.7776, 106.6954], 15);
                  true;
                `);
              }
            }}
          >
            <Text style={styles.quickActionText}>🏛️ Di tích</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={() => {
              if (webViewRef.current) {
                webViewRef.current.injectJavaScript(`
                  map.setView([10.7733, 106.7030], 15);
                  true;
                `);
              }
            }}
          >
            <Text style={styles.quickActionText}>🎉 Giải trí</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 16,
    backgroundColor: '#f8f8f8',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e1e1',
  },
  welcomeText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
    color: '#333',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  searchContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e1e1',
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#f8f8f8',
    borderWidth: 1,
    borderColor: '#e1e1e1',
    borderRadius: 8,
    padding: 12,
    marginRight: 8,
    fontSize: 16,
  },
  searchButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 12,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 50,
  },
  searchButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  resetButton: {
    backgroundColor: '#FF3B30',
    borderRadius: 8,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 50,
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  locationInfo: {
    padding: 16,
    backgroundColor: '#f0f8ff',
    borderTopWidth: 1,
    borderTopColor: '#e1e1e1',
  },
  locationName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  locationDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  locationRating: {
    fontSize: 14,
    color: '#FF9529',
    fontWeight: '500',
  },
  quickActions: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e1e1e1',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  quickActionButton: {
    backgroundColor: '#007AFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
  },
  quickActionText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default HomeScreen;