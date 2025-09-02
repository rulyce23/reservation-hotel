import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

interface Room {
  id: string;
  roomNumber: string;
  roomType: string;
  price: number;
  capacity: number;
  amenities: string[];
  image: string;
  isAvailable: boolean;
}

const RoomsScreen: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');

  const mockRooms: Room[] = [
    {
      id: '1',
      roomNumber: '101',
      roomType: 'Deluxe',
      price: 150,
      capacity: 2,
      amenities: ['WiFi', 'AC', 'TV'],
      image: 'https://via.placeholder.com/300x200',
      isAvailable: true,
    },
    {
      id: '2',
      roomNumber: '102',
      roomType: 'Suite',
      price: 250,
      capacity: 4,
      amenities: ['WiFi', 'AC', 'TV', 'Mini Bar'],
      image: 'https://via.placeholder.com/300x200',
      isAvailable: true,
    },
    {
      id: '3',
      roomNumber: '103',
      roomType: 'Single',
      price: 80,
      capacity: 1,
      amenities: ['WiFi', 'AC'],
      image: 'https://via.placeholder.com/300x200',
      isAvailable: false,
    },
  ];

  const filters = [
    { key: 'all', label: 'All Rooms' },
    { key: 'available', label: 'Available' },
    { key: 'deluxe', label: 'Deluxe' },
    { key: 'suite', label: 'Suite' },
  ];

  const filteredRooms = mockRooms.filter(room => {
    const matchesSearch = room.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         room.roomType.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (selectedFilter === 'all') return matchesSearch;
    if (selectedFilter === 'available') return matchesSearch && room.isAvailable;
    if (selectedFilter === 'deluxe') return matchesSearch && room.roomType.toLowerCase() === 'deluxe';
    if (selectedFilter === 'suite') return matchesSearch && room.roomType.toLowerCase() === 'suite';
    
    return matchesSearch;
  });

  const renderRoom = ({ item }: { item: Room }) => (
    <TouchableOpacity style={styles.roomCard}>
      <Image source={{ uri: item.image }} style={styles.roomImage} />
      <View style={styles.roomContent}>
        <View style={styles.roomHeader}>
          <Text style={styles.roomNumber}>Room {item.roomNumber}</Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: item.isAvailable ? '#4caf50' : '#f44336' }
          ]}>
            <Text style={styles.statusText}>
              {item.isAvailable ? 'Available' : 'Occupied'}
            </Text>
          </View>
        </View>
        
        <Text style={styles.roomType}>{item.roomType}</Text>
        <Text style={styles.roomCapacity}>{item.capacity} guests</Text>
        
        <View style={styles.amenitiesContainer}>
          {item.amenities.map((amenity, index) => (
            <View key={index} style={styles.amenityTag}>
              <Text style={styles.amenityText}>{amenity}</Text>
            </View>
          ))}
        </View>
        
        <View style={styles.roomFooter}>
          <Text style={styles.price}>${item.price}/night</Text>
          <TouchableOpacity 
            style={[
              styles.bookButton,
              { backgroundColor: item.isAvailable ? '#2196f3' : '#ccc' }
            ]}
            disabled={!item.isAvailable}
          >
            <Text style={styles.bookButtonText}>
              {item.isAvailable ? 'Book Now' : 'Unavailable'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Rooms</Text>
        <TouchableOpacity style={styles.filterButton}>
          <Ionicons name="filter" size={24} color="#2196f3" />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#666" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search rooms..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Filters */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.filtersContainer}
        contentContainerStyle={styles.filtersContent}
      >
        {filters.map((filter) => (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.filterChip,
              selectedFilter === filter.key && styles.filterChipActive
            ]}
            onPress={() => setSelectedFilter(filter.key)}
          >
            <Text style={[
              styles.filterChipText,
              selectedFilter === filter.key && styles.filterChipTextActive
            ]}>
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Rooms List */}
      <FlatList
        data={filteredRooms}
        renderItem={renderRoom}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.roomsList}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  filterButton: {
    padding: 8,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 45,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    color: '#333',
  },
  filtersContainer: {
    marginBottom: 20,
  },
  filtersContent: {
    paddingHorizontal: 20,
  },
  filterChip: {
    backgroundColor: 'white',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  filterChipActive: {
    backgroundColor: '#2196f3',
    borderColor: '#2196f3',
  },
  filterChipText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: 'white',
  },
  roomsList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  roomCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  roomImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  roomContent: {
    padding: 15,
  },
  roomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  roomNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  roomType: {
    fontSize: 16,
    color: '#2196f3',
    fontWeight: '600',
    marginBottom: 4,
  },
  roomCapacity: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  amenitiesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 15,
  },
  amenityTag: {
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 8,
    marginBottom: 4,
  },
  amenityText: {
    fontSize: 12,
    color: '#666',
  },
  roomFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  price: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  bookButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
  },
  bookButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default RoomsScreen;
