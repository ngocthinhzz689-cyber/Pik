import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { useRouter } from 'expo-router';
import { courtsApi } from '@/services/api';
import Colors from '@/constants/colors';

export default function MapScreen() {
  const router = useRouter();
  const [courts, setCourts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Default coordinate (Vị trí mặc định ở giữa Việt Nam hoặc Hồ Chí Minh)
  const initialRegion = {
    latitude: 10.776, // TP.HCM (Ví dụ)
    longitude: 106.669,
    latitudeDelta: 0.1, // Độ phóng to
    longitudeDelta: 0.1,
  };

  useEffect(() => {
    fetchCourts();
  }, []);

  const fetchCourts = async () => {
    try {
      const response = await courtsApi.getAll();
      if (response && response.courts) {
        setCourts(response.courts);
      }
    } catch (error) {
      console.log('Error fetching courts:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView 
        style={styles.map} 
        initialRegion={initialRegion}
        showsUserLocation={true}
      >
        {courts.map((court) => {
          if (!court.lat || !court.lng) return null;

          return (
            <Marker
              key={court.courtId || court.courtName}
              coordinate={{ latitude: court.lat, longitude: court.lng }}
              title={court.courtName}
              description={court.address}
            >
              {/* Custom Marker Icon (Hình vợt Pickleball / Bóng bàn) */}
              <View style={styles.markerContainer}>
                <Text style={styles.markerEmoji}>🏓</Text>
              </View>

              <Callout onPress={() => router.push(`/court-detail?id=${court.courtId}`)}>
                <View style={styles.calloutContainer}>
                  <Text style={styles.calloutTitle}>{court.courtName}</Text>
                  <Text style={styles.calloutDescription}>{court.address}</Text>
                  <Text style={styles.calloutAction}>Nhấn để xem sân &gt;</Text>
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>

      {courts.length === 0 && !loading && (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Chưa có sân nào trên bản đồ.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calloutContainer: {
    width: 200,
    padding: 10,
  },
  calloutTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 5,
  },
  calloutDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  calloutAction: {
    fontSize: 12,
    color: '#007AFF', // Tương tự màu iOS default action
    fontWeight: 'bold',
    marginTop: 5,
  },
  markerContainer: {
    backgroundColor: 'white',
    padding: 5,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.primary,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  markerEmoji: {
    fontSize: 20,
  },
  emptyContainer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  emptyText: {
    color: 'white',
    fontWeight: 'bold',
  }
});
